@scenario5 @integratedMS @applicationForm
Feature: Scenario 5 - Integrated MS in Data Science & AI Application Form Validation
  As an Edureka visitor and QA tester
  I want to submit the Integrated MS in Data Science & AI application form
  So that I can verify successful application submission and email validation

  Background:
    Given the user is on the Edureka homepage without logging in

  # --------------------------------------------------
  # POSITIVE TEST CASE 1 - VALID APPLICATION DETAILS
  # --------------------------------------------------
  @TC_MS_001
  Scenario: Verify successful application with valid details
    When the user clicks on "All Courses"
    And the user selects "Project Management and Methodologies"
    And the user opens "Advanced Executive Certificate in Supply Chain Strategy"
    And the user clicks on "View Course Details"
    And the user navigates to "Integrated MS in Data Science & AI by Birchwood University"
    And the user clicks on "Explore Now"
    Then the application form should be displayed
    When the user enters name "ABC"
    And the user enters email "qa.user@example.com"
    And the user enters mobile number "2025550100"
    And the user selects highest education "Bachelor's"
    And the user selects work experience "0-1 Years"
    And the user clicks on "Apply Now"
    Then the user closes the browser

  # --------------------------------------------------
  # NEGATIVE TEST CASE 2 - EMAIL WITHOUT @ SYMBOL
  # --------------------------------------------------
  @TC_MS_002
  Scenario: Verify email validation when email address does not contain an @ symbol
    When the user clicks on "All Courses"
    And the user selects "Project Management and Methodologies"
    And the user opens "Advanced Executive Certificate in Supply Chain Strategy"
    And the user clicks on "View Course Details"
    And the user navigates to "Integrated MS in Data Science & AI by Birchwood University"
    And the user clicks on "Explore Now"
    Then the application form should be displayed
    When the user enters name "pqr"
    And the user enters email "invalid.test"
    And the user enters mobile number "2025550100"
    And the user selects highest education "Bachelor's"
    And the user selects work experience "0-1 Years"
    And the user clicks on "Apply Now"
    Then the email validation message should contain "Please include an '@' in the email address"
    But the application should not be submitted successfully

  # --------------------------------------------------
  # NEGATIVE TEST CASE 3 - INVALID EMAIL FORMAT
  # --------------------------------------------------
  @TC_MS_003
  Scenario: Verify email validation for an invalid email address
    When the user clicks on "All Courses"
    And the user selects "Project Management and Methodologies"
    And the user opens "Advanced Executive Certificate in Supply Chain Strategy"
    And the user clicks on "View Course Details"
    And the user navigates to "Integrated MS in Data Science & AI by Birchwood University"
    And the user clicks on "Explore Now"
    Then the application form should be displayed
    When the user enters name "xyz"
    And the user enters email "testgmail.com"
    And the user enters mobile number "2025550100"
    And the user selects highest education "Bachelor's"
    And the user selects work experience "0-1 Years"
    And the user clicks on "Apply Now"
    Then the email validation message "Please include an '@' in the email address. 'testgmail.com' is missing an '@'." should be displayed
    But the application should not be submitted successfully

  # --------------------------------------------------
  # NEGATIVE TEST CASE 4 - INVALID EMAIL WITH PLUS SYMBOL
  # --------------------------------------------------
  @TC_MS_004
  Scenario: Verify email validation when plus symbol is used after the domain separator
    When the user clicks on "All Courses"
    And the user selects "Project Management and Methodologies"
    And the user opens "Advanced Executive Certificate in Supply Chain Strategy"
    And the user clicks on "View Course Details"
    And the user navigates to "Integrated MS in Data Science & AI by Birchwood University"
    And the user clicks on "Explore Now"
    Then the application form should be displayed
    When the user enters name "nkjbjj"
    And the user enters email "test@gmail.+com"
    And the user enters mobile number "2025550100"
    And the user selects highest education "Bachelor's"
    And the user selects work experience "0-1 Years"
    And the user clicks on "Apply Now"
    Then the email validation message should contain "A part following"
    And the email validation message should contain "should not contain the symbol"
    But the application should not be submitted successfully
