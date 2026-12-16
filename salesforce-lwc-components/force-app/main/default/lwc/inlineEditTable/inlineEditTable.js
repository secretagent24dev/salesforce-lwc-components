import { LightningElement, api, wire } from 'lwc';
import { getObjectInfo } from 'lightning/uiObjectInfoApi';
import { updateRecord } from 'lightning/uiRecordApi';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getRecords from '@salesforce/apex/InlineEditTableController.getRecords';

/** Maps Salesforce field data types to lightning-datatable column types. */
const TYPE_MAP = {
    Boolean: 'boolean',
    Currency: 'currency',
    Date: 'date-local',
    DateTime: 'date',
    Double: 'number',
    Int: 'number',
    Email: 'email',
    Percent: 'percent',
    Phone: 'phone',
    Url: 'url'
};

/**
 * A configurable table with inline editing for any object.
 * Columns, labels, types and which cells are editable come from the object's
 * metadata, so field-level security is respected automatically.
 * Saving uses Lightning Data Service (updateRecord): validation rules and
 * permissions apply exactly as on the record page.
 */
export default class InlineEditTable extends LightningElement {
    @api objectApiName = 'Account';
    @api fieldNames = 'Name,Industry,Phone';
    @api recordLimit = 50;
    @api title = 'Records';

    records = [];
    columns = [];
    draftValues = [];
    error;
    isSaving = false;
    wiredRecordsResult;

    get fieldList() {
        return (this.fieldNames || '')
            .split(',')
            .map((name) => name.trim())
            .filter((name) => name);
    }

    get hasRecords() {
        return this.records.length > 0;
    }

    @wire(getObjectInfo, { objectApiName: '$objectApiName' })
    wiredObjectInfo({ data, error }) {
        if (data) {
            this.columns = this.fieldList
                .filter((name) => data.fields[name])
                .map((name) => {
                    const field = data.fields[name];
                    return {
                        label: field.label,
                        fieldName: name,
                        type: TYPE_MAP[field.dataType] || 'text',
                        editable: field.updateable
                    };
                });
        } else if (error) {
            this.error = this.messageFrom(error);
        }
    }

    @wire(getRecords, { objectApiName: '$objectApiName', fieldNames: '$fieldList', recordLimit: '$recordLimit' })
    wiredRecords(result) {
        this.wiredRecordsResult = result;
        if (result.data) {
            this.records = result.data;
            this.error = undefined;
        } else if (result.error) {
            this.records = [];
            this.error = this.messageFrom(result.error);
        }
    }

    async handleSave(event) {
        const drafts = event.detail.draftValues;
        this.isSaving = true;
        try {
            // Each draft already contains the record Id plus the changed fields.
            await Promise.all(drafts.map((draft) => updateRecord({ fields: { ...draft } })));
            this.draftValues = [];
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Saved',
                    message: `${drafts.length} record${drafts.length === 1 ? '' : 's'} updated.`,
                    variant: 'success'
                })
            );
            await refreshApex(this.wiredRecordsResult);
        } catch (error) {
            this.dispatchEvent(
                new ShowToastEvent({ title: 'Could not save', message: this.messageFrom(error), variant: 'error' })
            );
        } finally {
            this.isSaving = false;
        }
    }

    messageFrom(error) {
        if (error && error.body) {
            if (error.body.message) {
                return error.body.message;
            }
            if (error.body.output && error.body.output.errors && error.body.output.errors.length) {
                return error.body.output.errors[0].message;
            }
        }
        return (error && error.message) || 'Unknown error';
    }
}
