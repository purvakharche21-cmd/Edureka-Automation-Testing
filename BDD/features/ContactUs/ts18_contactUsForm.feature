@TS_18
Feature: Contact Us Form Fields

  @TC_171 @TC_177 @positive
  Scenario: Verify Contact Us form fields and submit button are visible
    Given user navigates from homepage in JSON "tests/TestData/contactData.json" key "urls.homeUrl" to the Contact Us page
    Then all Contact Us form fields should be visible on the page
    And the Send Message button should be visible and enabled

  @TC_172 @TC_173 @TC_174 @TC_175 @TC_176 @positive @excel
  Scenario: Submit Contact Us enquiry using Excel test data
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills and submits the form from Excel "tests/TestData/contactTestData.xlsx" sheet "ValidEnquiry" row "TS18_Valid"
    Then no field validation errors should be shown
    And the enquiry confirmation message from JSON "tests/TestData/contactData.json" key "expectedMessages.successText" should be displayed

  @TC_172 @TC_173 @TC_174 @TC_176 @positive @json
  Scenario: Submit Contact Us enquiry using JSON test data
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills and submits the form from JSON "tests/TestData/contactData.json" key "validEnquiry"
    Then the enquiry confirmation message from JSON "tests/TestData/contactData.json" key "expectedMessages.successText" should be displayed

  @TC_179 @TC_180 @negative @excel
  Scenario Outline: Verify error message for invalid <testCaseId> input from Excel
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills and submits invalid data from Excel "tests/TestData/contactTestData.xlsx" sheet "NegativeCases" row "<testCaseId>"
    Then expected validation error from Excel "tests/TestData/contactTestData.xlsx" sheet "NegativeCases" row "<testCaseId>" should appear
    But the enquiry form should not be submitted

    Examples:
      | testCaseId |
      | TC_179     |
      | TC_180_len |
      | TC_180_alp |
