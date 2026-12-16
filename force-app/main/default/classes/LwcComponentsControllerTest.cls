@IsTest
private class LwcComponentsControllerTest {

    @TestSetup
    static void setup() {
        insert new List<Account>{
            new Account(Name = 'Acme Corp', Industry = 'Technology', Phone = '555-0100'),
            new Account(Name = 'Acme Labs', Industry = 'Biotechnology'),
            new Account(Name = 'Globex')
        };
    }

    @IsTest
    static void getRecords_returnsRequestedFields() {
        List<SObject> records = InlineEditTableController.getRecords(
            'Account', new List<String>{ 'Name', 'industry', 'Phone', 'Name' }, 2);

        Assert.areEqual(2, records.size(), 'The record limit should apply');
        Map<String, Object> fields = records[0].getPopulatedFieldsAsMap();
        Assert.isTrue(fields.containsKey('Name'));
        Assert.isTrue(fields.containsKey('Industry'), 'Field names are normalized to their API names');
    }

    @IsTest
    static void getRecords_capsTheLimit() {
        List<SObject> records = InlineEditTableController.getRecords('Account', new List<String>{ 'Name' }, 100000);
        Assert.areEqual(3, records.size());
    }

    @IsTest
    static void getRecords_rejectsUnknownFieldOrObject() {
        Boolean unknownField = false;
        Boolean unknownObject = false;
        Boolean injection = false;
        try {
            InlineEditTableController.getRecords('Account', new List<String>{ 'NotAField__c' }, 10);
        } catch (AuraHandledException e) {
            unknownField = true;
        }
        try {
            InlineEditTableController.getRecords('NotAnObject__c', new List<String>{ 'Name' }, 10);
        } catch (AuraHandledException e) {
            unknownObject = true;
        }
        try {
            InlineEditTableController.getRecords('Account', new List<String>{ 'Name FROM User --' }, 10);
        } catch (AuraHandledException e) {
            injection = true;
        }
        Assert.isTrue(unknownField);
        Assert.isTrue(unknownObject);
        Assert.isTrue(injection, 'Anything that is not a real field name must be rejected');
    }

    @IsTest
    static void search_matchesNameField() {
        List<RecordLookupController.Result> results = RecordLookupController.search('Account', 'acme');
        Assert.areEqual(2, results.size());
        Assert.areEqual('Acme Corp', results[0].title);
    }

    @IsTest
    static void search_ignoresShortTerms() {
        Assert.areEqual(0, RecordLookupController.search('Account', 'a').size());
        Assert.areEqual(0, RecordLookupController.search('Account', null).size());
    }

    @IsTest
    static void search_usesCaseNumberForCase() {
        insert new Case(Subject = 'Test');
        String caseNumber = [SELECT CaseNumber FROM Case LIMIT 1].CaseNumber;

        List<RecordLookupController.Result> results = RecordLookupController.search('Case', caseNumber);
        Assert.areEqual(1, results.size());
        Assert.areEqual(caseNumber, results[0].title);
    }

    @IsTest
    static void search_rejectsUnknownObject() {
        try {
            RecordLookupController.search('NotAnObject__c', 'abc');
            Assert.fail('Expected an AuraHandledException');
        } catch (AuraHandledException e) {
            Assert.isNotNull(e);
        }
    }
}
