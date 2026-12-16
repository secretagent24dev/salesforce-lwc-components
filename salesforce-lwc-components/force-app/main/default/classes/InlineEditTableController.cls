/**
 * InlineEditTableController
 *
 * Loads records for the inlineEditTable component. Object and field names come
 * from the page configuration, so every name is checked against the schema
 * before it goes into the query (no SOQL injection), and the query runs in
 * user mode (field-level security and sharing apply).
 */
public with sharing class InlineEditTableController {

    public static final Integer MAX_RECORDS = 200;

    @AuraEnabled(cacheable=true)
    public static List<SObject> getRecords(String objectApiName, List<String> fieldNames, Integer recordLimit) {
        try {
            Schema.DescribeSObjectResult objectDescribe = SchemaGuard.describeObject(objectApiName);
            List<String> safeFields = SchemaGuard.accessibleFields(objectDescribe, fieldNames);

            Integer safeLimit = (recordLimit == null || recordLimit < 1) ? 50 : Math.min(recordLimit, MAX_RECORDS);
            String query = 'SELECT Id, ' + String.join(safeFields, ', ') +
                ' FROM ' + objectDescribe.getName() +
                ' ORDER BY LastModifiedDate DESC LIMIT :recordLimit';

            return Database.queryWithBinds(query, new Map<String, Object>{ 'recordLimit' => safeLimit }, AccessLevel.USER_MODE);
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }
}
