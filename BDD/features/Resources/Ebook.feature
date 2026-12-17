
Feature: Edureka AWS eBook Module

  Background:
    Given user opens the Edureka AWS eBook page

  @TC_01 @Static
  Scenario: Verify eBook Header, Metadata and Form Visibility
    Then the eBook heading should be visible
    And the author name should be visible
    And all eBook form fields should be visible
    And the Download Ebook link should be visible

  @TC_02 @Positive
  Scenario: Verify eBook Form with Valid Details
    When user enters name "Sneha Patil", email "sneha.patil@example.com", and phone "9822011223"
    Then the name field should contain "Sneha Patil"
    And the email field should contain "sneha.patil@example.com"
    And the phone field should contain "9822011223"

  @TC_03 @Positive
  Scenario: Verify eBook Form with Multi-Word Name
    When user enters name "Vikram Rajendra Joshi", email "vikram.j@example.com", and phone "9765432109"
    Then the name field should contain "Vikram Rajendra Joshi"
    And the email field should contain "vikram.j@example.com"
    And the phone field should contain "9765432109"

  @TC_04 @DataDriven
  Scenario Outline: Verify eBook Form with Different Phone Numbers
    When user enters name "Test User", email "testuser@example.com", and phone "<phone>"
    Then the phone field should contain "<phone>"

    Examples:
      | phone      |
      | 9822011223 |
      | 9765432109 |
      | 9876543210 |

  @TC_05 @Negative
  Scenario: Verify Invalid Email Validation
    When user enters name "Test User", email "testusergmail.com", and phone "9876543210"
    Then the name field should contain "Test User"
    And the phone field should contain "9876543210"
    But the email should be considered invalid
