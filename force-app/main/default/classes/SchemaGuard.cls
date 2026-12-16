/**
 * SchemaGuard
 *
 * Validates object and field names that come from configuration or the browser,
 * so they can be used safely in dynamic SOQL.
 */
public with sharing class SchemaGuard {

    public class SchemaException extends Exception {}

    /** Returns the describe for an object the user can access, or throws. */
    public static Schema.DescribeSObjectResult describeObject(String objectApiName) {
        Schema.SObjectType objectType = String.isBlank(objectApiName)
            ? null
            : Schema.getGlobalDescribe().get(objectApiName.trim());
        if (objectType == null) {
            throw new SchemaException('Unknown object: ' + objectApiName);
        }
        Schema.DescribeSObjectResult describe = objectType.getDescribe();
        if (!describe.isAccessible()) {
            throw new SchemaException('You do not have access to ' + describe.getLabel());
        }
        return describe;
    }

    /**
     * Returns the canonical API names of the requested fields.
     * Throws if a field does not exist or the user cannot read it.
     */
    public static List<String> accessibleFields(Schema.DescribeSObjectResult objectDescribe, List<String> fieldNames) {
        if (fieldNames == null || fieldNames.isEmpty()) {
            throw new SchemaException('At least one field is required.');
        }
        Map<String, Schema.SObjectField> fieldMap = objectDescribe.fields.getMap();
        List<String> result = new List<String>();
        Set<String> seen = new Set<String>{ 'id' };
        for (String name : fieldNames) {
            String key = name == null ? '' : name.trim().toLowerCase();
            Schema.SObjectField field = fieldMap.get(key);
            if (field == null) {
                throw new SchemaException('Unknown field: ' + name);
            }
            Schema.DescribeFieldResult fieldDescribe = field.getDescribe();
            if (!fieldDescribe.isAccessible()) {
                throw new SchemaException('You do not have access to the field ' + fieldDescribe.getLabel());
            }
            if (seen.add(key)) {
                result.add(fieldDescribe.getName());
            }
        }
        return result;
    }

    /** The name field of an object (Name for most, CaseNumber for Case, Subject for Task, ...). */
    public static String nameField(Schema.DescribeSObjectResult objectDescribe) {
        for (Schema.SObjectField field : objectDescribe.fields.getMap().values()) {
            Schema.DescribeFieldResult fieldDescribe = field.getDescribe();
            if (fieldDescribe.isNameField()) {
                return fieldDescribe.getName();
            }
        }
        throw new SchemaException(objectDescribe.getName() + ' has no name field.');
    }
}
