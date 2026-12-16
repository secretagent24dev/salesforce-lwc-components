import { createElement } from 'lwc';
import FileUploader from 'c/fileUploader';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function render(props = {}) {
    const element = createElement('c-file-uploader', { is: FileUploader });
    Object.assign(element, { recordId: '001000000000001', ...props });
    document.body.appendChild(element);
    return element;
}

describe('c-file-uploader', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('passes accepted formats and record id to the upload control', () => {
        const element = render({ acceptedFormats: '.pdf, .png', multiple: true });
        const upload = element.shadowRoot.querySelector('lightning-file-upload');

        expect(upload.recordId).toBe('001000000000001');
        expect(upload.accept).toEqual(['.pdf', '.png']);
        expect(upload.multiple).toBe(true);
        expect(upload.disabled).toBe(false);
    });

    it('is disabled without a record id', () => {
        const element = render({ recordId: undefined });
        expect(element.shadowRoot.querySelector('lightning-file-upload').disabled).toBe(true);
    });

    it('lists uploaded files, shows a toast and fires uploadfinished', async () => {
        const element = render();
        const toastHandler = jest.fn();
        const finishedHandler = jest.fn();
        element.addEventListener('lightning__showtoast', toastHandler);
        element.addEventListener('uploadfinished', finishedHandler);

        const files = [
            { name: 'contract.pdf', documentId: '069000000000001' },
            { name: 'logo.png', documentId: '069000000000002' }
        ];
        element.shadowRoot
            .querySelector('lightning-file-upload')
            .dispatchEvent(new CustomEvent('uploadfinished', { detail: { files } }));
        await flushPromises();

        const links = element.shadowRoot.querySelectorAll('ul.files a');
        expect(links.length).toBe(2);
        expect(links[0].textContent).toBe('contract.pdf');
        expect(links[0].getAttribute('href')).toBe('/lightning/r/ContentDocument/069000000000001/view');
        expect(toastHandler.mock.calls[0][0].detail.message).toBe('2 files uploaded.');
        expect(finishedHandler.mock.calls[0][0].detail.files).toEqual(files);
    });
});
