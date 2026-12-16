import { createElement } from 'lwc';
import InlineEditTable from 'c/inlineEditTable';
import { getObjectInfo } from 'lightning/uiObjectInfoApi';
import { updateRecord } from 'lightning/uiRecordApi';
import { refreshApex } from '@salesforce/apex';
import getRecords from '@salesforce/apex/InlineEditTableController.getRecords';

jest.mock(
    '@salesforce/apex/InlineEditTableController.getRecords',
    () => {
        const { createApexTestWireAdapter } = require('@salesforce/sfdx-lwc-jest');
        return { default: createApexTestWireAdapter(jest.fn()) };
    },
    { virtual: true }
);
jest.mock('@salesforce/apex', () => ({ refreshApex: jest.fn(() => Promise.resolve()) }), { virtual: true });

const OBJECT_INFO = {
    apiName: 'Account',
    fields: {
        Name: { label: 'Account Name', dataType: 'String', updateable: true },
        AnnualRevenue: { label: 'Annual Revenue', dataType: 'Currency', updateable: true },
        CreatedDate: { label: 'Created Date', dataType: 'DateTime', updateable: false }
    }
};
const RECORDS = [
    { Id: '001000000000001', Name: 'Acme', AnnualRevenue: 1000 },
    { Id: '001000000000002', Name: 'Globex', AnnualRevenue: 2000 }
];

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function render() {
    const element = createElement('c-inline-edit-table', { is: InlineEditTable });
    element.objectApiName = 'Account';
    element.fieldNames = 'Name, AnnualRevenue, CreatedDate, NotAField';
    document.body.appendChild(element);
    return element;
}

describe('c-inline-edit-table', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
        jest.clearAllMocks();
    });

    it('builds columns from object metadata and skips unknown fields', async () => {
        const element = render();
        getObjectInfo.emit(OBJECT_INFO);
        getRecords.emit(RECORDS);
        await flushPromises();

        const table = element.shadowRoot.querySelector('lightning-datatable');
        expect(table.data).toEqual(RECORDS);
        expect(table.columns).toEqual([
            { label: 'Account Name', fieldName: 'Name', type: 'text', editable: true },
            { label: 'Annual Revenue', fieldName: 'AnnualRevenue', type: 'currency', editable: true },
            { label: 'Created Date', fieldName: 'CreatedDate', type: 'date', editable: false }
        ]);
    });

    it('passes the field list and limit to Apex', async () => {
        render();
        await flushPromises();
        expect(getRecords.getLastConfig()).toEqual({
            objectApiName: 'Account',
            fieldNames: ['Name', 'AnnualRevenue', 'CreatedDate', 'NotAField'],
            recordLimit: 50
        });
    });

    it('saves drafts with updateRecord, shows a toast and refreshes', async () => {
        const element = render();
        getObjectInfo.emit(OBJECT_INFO);
        getRecords.emit(RECORDS);
        await flushPromises();

        const toastHandler = jest.fn();
        element.addEventListener('lightning__showtoast', toastHandler);

        const drafts = [{ Id: '001000000000001', Name: 'Acme Corp' }];
        element.shadowRoot.querySelector('lightning-datatable').dispatchEvent(
            new CustomEvent('save', { detail: { draftValues: drafts } })
        );
        await flushPromises();

        expect(updateRecord).toHaveBeenCalledWith({ fields: { Id: '001000000000001', Name: 'Acme Corp' } });
        expect(toastHandler.mock.calls[0][0].detail.variant).toBe('success');
        expect(refreshApex).toHaveBeenCalled();
    });

    it('shows an error toast when saving fails', async () => {
        updateRecord.mockRejectedValueOnce({ body: { message: 'Validation rule failed' } });
        const element = render();
        getObjectInfo.emit(OBJECT_INFO);
        getRecords.emit(RECORDS);
        await flushPromises();

        const toastHandler = jest.fn();
        element.addEventListener('lightning__showtoast', toastHandler);
        element.shadowRoot.querySelector('lightning-datatable').dispatchEvent(
            new CustomEvent('save', { detail: { draftValues: [{ Id: '001000000000001', Name: '' }] } })
        );
        await flushPromises();

        const toast = toastHandler.mock.calls[0][0].detail;
        expect(toast.variant).toBe('error');
        expect(toast.message).toBe('Validation rule failed');
    });

    it('shows the Apex error message', async () => {
        const element = render();
        getRecords.error({ message: 'Unknown field: NotAField' });
        await flushPromises();

        expect(element.shadowRoot.querySelector('p.error').textContent).toBe('Unknown field: NotAField');
        expect(element.shadowRoot.querySelector('lightning-datatable')).toBeNull();
    });
});
