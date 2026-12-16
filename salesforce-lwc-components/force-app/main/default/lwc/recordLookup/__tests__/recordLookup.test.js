import { createElement } from 'lwc';
import RecordLookup from 'c/recordLookup';
import search from '@salesforce/apex/RecordLookupController.search';

jest.mock('@salesforce/apex/RecordLookupController.search', () => ({ default: jest.fn() }), { virtual: true });

const RESULTS = [
    { id: '001000000000001', title: 'Acme Corp' },
    { id: '001000000000002', title: 'Acme Labs' }
];

const flushPromises = () => new Promise((resolve) => jest.requireActual('timers').setImmediate(resolve));

function render() {
    const element = createElement('c-record-lookup', { is: RecordLookup });
    element.objectApiName = 'Account';
    document.body.appendChild(element);
    return element;
}

async function type(element, value) {
    const input = element.shadowRoot.querySelector('input.search');
    input.value = value;
    input.dispatchEvent(new CustomEvent('input'));
    jest.advanceTimersByTime(300);
    await flushPromises();
}

describe('c-record-lookup', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        search.mockResolvedValue(RESULTS);
    });

    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        jest.clearAllMocks();
        jest.useRealTimers();
    });

    it('waits for 2 characters and debounces the search', async () => {
        const element = render();
        await type(element, 'A');
        expect(search).not.toHaveBeenCalled();

        await type(element, 'Ac');
        expect(search).toHaveBeenCalledTimes(1);
        expect(search).toHaveBeenCalledWith({ objectApiName: 'Account', searchTerm: 'Ac' });
        expect(element.shadowRoot.querySelectorAll('ul.results [role="option"]').length).toBe(2);
    });

    it('selects a result by click and fires select', async () => {
        const element = render();
        const handler = jest.fn();
        element.addEventListener('select', handler);
        await type(element, 'Acme');

        element.shadowRoot.querySelectorAll('[role="option"]')[1].click();
        await flushPromises();

        expect(handler.mock.calls[0][0].detail).toEqual({ recordId: '001000000000002', title: 'Acme Labs' });
        expect(element.shadowRoot.querySelector('lightning-pill.selected').label).toBe('Acme Labs');
    });

    it('supports keyboard navigation', async () => {
        const element = render();
        const handler = jest.fn();
        element.addEventListener('select', handler);
        await type(element, 'Acme');

        const input = element.shadowRoot.querySelector('input.search');
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        await flushPromises();
        expect(input.getAttribute('aria-activedescendant')).toBeTruthy();

        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        await flushPromises();
        expect(handler.mock.calls[0][0].detail.title).toBe('Acme Labs');
    });

    it('clears the selection', async () => {
        const element = render();
        const handler = jest.fn();
        element.addEventListener('select', handler);
        await type(element, 'Acme');
        element.shadowRoot.querySelector('[role="option"]').click();
        await flushPromises();

        element.shadowRoot.querySelector('lightning-pill.selected').dispatchEvent(new CustomEvent('remove'));
        await flushPromises();

        expect(handler.mock.calls[1][0].detail).toEqual({ recordId: null, title: null });
        expect(element.shadowRoot.querySelector('input.search')).not.toBeNull();
    });

    it('shows "No matches" for an empty result', async () => {
        search.mockResolvedValue([]);
        const element = render();
        await type(element, 'zzz');
        expect(element.shadowRoot.querySelector('p.no-results')).not.toBeNull();
    });

    it('shows the server error', async () => {
        search.mockRejectedValue({ body: { message: 'Unknown object: Foo' } });
        const element = render();
        await type(element, 'Acme');
        expect(element.shadowRoot.querySelector('p.error').textContent).toBe('Unknown object: Foo');
    });
});
