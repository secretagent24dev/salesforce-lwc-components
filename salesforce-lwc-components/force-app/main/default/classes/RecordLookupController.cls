/**
 * RecordLookupController
 *
 * Search for the recordLookup component: matches the object's name field,
 * with validated names and user-mode security.
 */
public with sharing class RecordLookupController {

    public class Result {
        @AuraEnabled public Id id;
        @AuraEnabled public String title;
    }

    @AuraEnabled(cacheable=true)
    public static List<Result> search(String objectApiName, String searchTerm) {
        try {
            if (String.isBlank(searchTerm) || searchTerm.trim().length() < 2) {
                return new List<Result>();
            }
            Schema.DescribeSObjectResult objectDescribe = SchemaGuard.describeObject(objectApiName);
            String nameField = SchemaGuard.nameField(objectDescribe);

            String query = 'SELECT Id, ' + nameField + ' FROM ' + objectDescribe.getName() +
                ' WHERE ' + nameField + ' LIKE :term ORDER BY ' + nameField + ' LIMIT 10';
            List<SObject> records = Database.queryWithBinds(query,
                new Map<String, Object>{ 'term' => '%' + searchTerm.trim() + '%' }, AccessLevel.USER_MODE);

            List<Result> results = new List<Result>();
            for (SObject record : records) {
                Result result = new Result();
                result.id = record.Id;
                result.title = String.valueOf(record.get(nameField));
                results.add(result);
            }
            return results;
        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage());
        }
    }
}
