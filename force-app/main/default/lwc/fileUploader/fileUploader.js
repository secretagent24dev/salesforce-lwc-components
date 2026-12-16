import { LightningElement, api } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

/**
 * Upload files to a record and list what was uploaded in this session.
 * Fires an "uploadfinished" event with the uploaded files, so a parent
 * component or flow can react.
 */
export default class FileUploader extends LightningElement {
    @api recordId;
    @api label = 'Upload files';
    /** Comma-separated extensions, for example ".pdf,.png,.jpg". Empty = any type. */
    @api acceptedFormats = '';
    @api multiple = false;

    uploadedFiles = [];

    get acceptList() {
        return (this.acceptedFormats || '')
            .split(',')
            .map((format) => format.trim())
            .filter((format) => format);
    }

    get hasFiles() {
        return this.uploadedFiles.length > 0;
    }

    get isDisabled() {
        return !this.recordId;
    }

    handleUploadFinished(event) {
        const files = event.detail.files || [];
        this.uploadedFiles = [
            ...this.uploadedFiles,
            ...files.map((file) => ({
                id: file.documentId,
                name: file.name,
                url: `/lightning/r/ContentDocument/${file.documentId}/view`
            }))
        ];

        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Upload complete',
                message: `${files.length} file${files.length === 1 ? '' : 's'} uploaded.`,
                variant: 'success'
            })
        );
        this.dispatchEvent(new CustomEvent('uploadfinished', { detail: { files } }));
    }
}
