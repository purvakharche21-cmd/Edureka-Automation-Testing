@TS_20
Feature: Enquiry Submission

  @TC_191 @TC_192 @TC_193 @TC_196 @TC_197 @positive @excel
  Scenario: Submit enquiry using Excel data and verify confirmation and reset
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills the Contact Us form from Excel "tests/TestData/contactTestData.xlsx" sheet "ValidEnquiry" row "TS20_Valid"
    Then the Send Message button should be visible and enabled
    When user clicks the Send Message button
    Then the enquiry confirmation message from JSON "tests/TestData/contactData.json" key "expectedMessages.successText" should be displayed
    And form fields should be cleared if submission succeeded

  @TC_198 @negative
  Scenario: Verify enquiry cannot be submitted with all mandatory fields empty
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user clicks Send Message without entering any details
    Then mandatory validation messages should appear for all required fields
    But the enquiry form should not be submitted

  @TC_199 @negative @excel
  Scenario: Verify error message appears when enquiry submission fails offline
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills the Contact Us form from Excel "tests/TestData/contactTestData.xlsx" sheet "ValidEnquiry" row "TS20_Valid"
    And user submits the enquiry while offline
    Then offline submission error from JSON "tests/TestData/contactData.json" key "expectedMessages.offlineErrorText" should appear
    But the enquiry success confirmation from JSON "tests/TestData/contactData.json" key "expectedMessages.successText" should not be displayed

  @TC_200 @negative @excel
  Scenario: Verify repeated rapid clicks do not send duplicate enquiries
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    When user fills the Contact Us form from Excel "tests/TestData/contactTestData.xlsx" sheet "ValidEnquiry" row "TS20_Repeat"
    And user double clicks the Send Message button rapidly
    Then only one enquiry submission request should be sent
    But duplicate enquiry requests should not be triggered
