Feature: Edureka Community Module

  Background:
    Given user opens the Edureka Community page


  @TC_01 @Positive
  Scenario: Verify searching a valid keyword returns Community results

    When user searches Community for valid keyword "Terraform"

    Then the Community search results for "Terraform" should be displayed


  @TC_02 @Negative
  Scenario: Verify searching a non-existent keyword displays No results found

    When user searches Community for invalid keyword "xyznonexistentquery99999"

    Then the Community page should display no results found for "xyznonexistentquery99999"


  @TC_03 @Parameterized
  Scenario Outline: Verify Community search works for multiple technical keywords

    When user searches Community for valid keyword "<keyword>"

    Then the Community search results for "<keyword>" should be displayed

    Examples:
      | keyword   |
      | Terraform |
      | Selenium  |
      | Java      |
      | AWS       |
      | Jenkins   |


  @TC_04 @Static
  Scenario: Verify Community page heading, search bar, and navigation elements are visible

    Then the Community page heading, search bar, and navigation elements should be visible


  @TC_05 @DataDriven
  Scenario Outline: Verify Community category navigation from "<source>" test data

    When user navigates through Community categories from "<source>" test data

    Then every Community category from "<source>" should load its respective page

    Examples:
      | source |
      | json   |
      | csv    |
      | excel  |
