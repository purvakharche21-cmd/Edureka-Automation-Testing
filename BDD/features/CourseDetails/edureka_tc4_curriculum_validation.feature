@e2e @edureka
Feature: TC4 - Curriculum mobile number validation
  As an Edureka visitor
  I want invalid mobile numbers blocked during curriculum download
  So that invalid contact details cannot continue

  @TC4
  Scenario: TC4 - Prevent curriculum download when mobile number has letters
    Given the user opens the Edureka home page
    And the user navigates to the Generative AI Master Program details page
    And the user clicks on "Download Curriculum"
    When the user enters a valid email "qa.negative.test@example.com"
    And the user enters an invalid mobile number "ABCDFGHJKO"
    And the user clicks on "Start Download"
    Then the error message "Only numeric values are allowed." should appear
    But the user should not be allowed to continue to the next step
