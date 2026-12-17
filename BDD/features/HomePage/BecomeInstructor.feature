Feature: Become an Instructor Application Form

  @TC_251 @datadriven @json
  Scenario: Verify Become an Instructor form using JSON test data
    Given user is on the Edureka homepage
    When user navigates to the Work With Us section
    And user clicks on "Become an Instructor"
    Then the instructor application form should be displayed
    When user submits the instructor form using JSON test data
    Then the form validation result should be verified for each test case
