@e2e @edureka
Feature: Edureka End-to-End Curriculum Download and Validation

  As an Edureka user and QA tester
  I want to verify login functionality, course page elements, and Generative AI curriculum downloading
  So that valid downloads and invalid input validations work correctly

  # ==================================================
  # TC1 - LOGIN AND LOGOUT USING TWO USERS
  # ==================================================

  @TC1 
  Scenario: TC1 - Verify login and logout using two users
    Given the user opens the Edureka home page
    When the user logs in and logs out using Excel "tests/TestData/loginData.xlsx"
    Then both users should be able to log in and log out successfully
    And the "All Courses" tab should be visible

  # ==================================================
  # TC2 - STATIC VALIDATION OF COURSE ELEMENTS
  # No login required
  # ==================================================

  @TC2 
  Scenario: TC2 - Verify course elements, form fields, and URLs without login
    Given the user opens the Edureka home page
    Then the "All Courses" tab should be visible
    When the user clicks on "All Courses"
    Then the "Artificial Intelligence" category should be visible
    When the user selects "Artificial Intelligence"
    Then the "Generative AI Master Program" title should be visible
    And the "View Course Details" button should be visible
    When the user clicks on "View Course Details"
    Then the course details page URL should be valid
    And the "Download Curriculum" button should be visible
    And the curriculum download link pattern should be valid
    When the user clicks on "Download Curriculum"
    Then the email and mobile number input fields should be visible
    And the "Start Download" button should be visible
    When the user enters valid test email and mobile number
    And the user clicks on "Start Download"
    Then the "Pricing and Discounts" option should be visible
    And the "Submit" button should be visible

  # ==================================================
  # TC3 - POSITIVE CURRICULUM DOWNLOAD
  # No login required
  # ==================================================

  @TC3 
  Scenario: TC3 - Download the Generative AI curriculum with valid details
    Given the user opens the Edureka home page
    And the user navigates to the Generative AI Master Program details page
    When the user clicks on "Download Curriculum"
    And the user enters valid test email and mobile number
    And the user clicks on "Start Download"
    And the user selects "Pricing and Discounts"
    And the user submits the curriculum form
    Then the curriculum file download should start and save locally
    And the curriculum download URL should be valid
    And the course details page URL should be valid
    And the downloaded curriculum PDF file should exist and open properly

