# Salesforce LWC Components

Three reusable Lightning Web Components, configurable in Lightning App Builder and Flow, with secure Apex controllers and **Jest tests**.

**📖 Step-by-step guide:** [Reusable LWC Components with Secure Dynamic SOQL](https://secretagent24.com/secure-lwc-components-dynamic-soql)

| Component | What it does | Where |
|---|---|---|
| **Inline Edit Table** (`c-inline-edit-table`) | Table of any object with inline editing. Columns, labels, types and editable cells come from the object's metadata. | App, Home and Record pages |
| **File Uploader** (`c-file-uploader`) | Upload files to a record, list them with links, and fire an `uploadfinished` event. | Record pages, Flow screens |
| **Record Lookup** (`c-record-lookup`) | Searchable lookup for any object, with debounce and keyboard navigation. Fires `select`. | App and Record pages, Flow screens |

## Highlights

- **Security first.** Object and field names from page configuration are validated against the schema (`SchemaGuard`) before they reach dynamic SOQL, so there is no SOQL injection. Queries use `Database.queryWithBinds(…, AccessLevel.USER_MODE)`, so field-level security and sharing apply.
- **Metadata-driven.** The table reads field labels, data types and `updateable` from `getObjectInfo`. A field the user can't edit is read-only automatically.
- **Lightning Data Service for saves.** Inline edits are saved with `updateRecord`, so validation rules, triggers and permissions behave exactly as on the record page. Errors appear in a toast.
- **Accessible lookup.** Combobox and listbox roles, `aria-expanded`, `aria-activedescendant`, and arrow keys, Enter and Escape.
- **Tested.** 14 Jest tests for the components and 7 Apex tests for the controllers.

## Usage

### Inline Edit Table

In Lightning App Builder, drag **Inline Edit Table** onto a page and set:

- **Object API name**: `Opportunity`
- **Fields**: `Name,StageName,Amount,CloseDate`
- **Maximum records**: `50`

Or in markup:

```html
<c-inline-edit-table object-api-name="Contact" field-names="Name,Email,Phone,Title" title="Contacts"></c-inline-edit-table>
```

### File Uploader

```html
<c-file-uploader record-id={recordId} accepted-formats=".pdf,.png,.jpg" multiple onuploadfinished={handleFiles}></c-file-uploader>
```

```js
handleFiles(event) {
    // [{ name: 'contract.pdf', documentId: '069…' }, …]
    console.log(event.detail.files);
}
```

### Record Lookup

```html
<c-record-lookup object-api-name="Account" label="Customer" icon-name="standard:account" onselect={handleSelect}></c-record-lookup>
```

```js
handleSelect(event) {
    const { recordId, title } = event.detail; // both null when the selection is cleared
}
```

It works with any object: it searches the object's name field (`Name`, `CaseNumber` for Case, and so on).

## Deploy

```bash
sf org login web --alias my-org
sf project deploy start --target-org my-org
```

Give users access to the Apex classes `InlineEditTableController` and `RecordLookupController` (for example through a permission set).

## Run the tests

```bash
npm install
npm test                                                              # Jest: 14 component tests
sf apex run test --class-names LwcComponentsControllerTest --result-format human --target-org my-org
```

## Project structure

```
force-app/main/default/
├── classes/
│   ├── SchemaGuard.cls                    validates object and field names
│   ├── InlineEditTableController.cls      records for the table
│   ├── RecordLookupController.cls         search for the lookup
│   └── LwcComponentsControllerTest.cls
└── lwc/
    ├── inlineEditTable/   (+ __tests__)
    ├── fileUploader/      (+ __tests__)
    └── recordLookup/      (+ __tests__)
```

## License

MIT. See [LICENSE](LICENSE).

---

Built by **[Secret Agent 24](https://secretagent24.com)**: Salesforce consulting, development and AI integrations.

- 📖 Guide: [Reusable LWC Components with Secure Dynamic SOQL](https://secretagent24.com/secure-lwc-components-dynamic-soql)
- 🛠️ Need this built for your org? [Salesforce Apex & LWC development](https://secretagent24.com/salesforce-apex-lwc-development)
- 📚 More: [all Salesforce guides](https://secretagent24.com/guides)

*Salesforce and Lightning are trademarks of Salesforce, Inc. This project is independent and not affiliated with Salesforce.*
