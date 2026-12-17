@TS_17
Feature: Contact Information Display

  @TC_161 @TC_162 @TC_163 @TC_164 @TC_165 @TC_167 @positive @excel
  Scenario: Verify company name, address, email, phone, and readability from Excel
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    Then contact details should match expected company, address, email, and phone from Excel "tests/TestData/contactTestData.xlsx" sheet "ContactInfo" row "TS17_Details"
    And contact information text should be clearly readable

  @TC_166 @positive @excel
  Scenario: Verify Google Maps office location link is valid
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    Then the Google Maps location link should match Excel "tests/TestData/contactTestData.xlsx" sheet "ContactInfo" row "TS17_Details"

  @TC_168 @TC_169 @TC_170 @negative
  Scenario: Verify displayed contact details have no invalid formats or broken links
    Given user opens the Contact Us page from JSON "tests/TestData/contactData.json" key "urls.contactUsUrl"
    Then all displayed contact emails and phone numbers should be populated
    But no displayed email should have an invalid format
    And no displayed phone number should have fewer than 10 digits
    And no contact link should be empty or broken
