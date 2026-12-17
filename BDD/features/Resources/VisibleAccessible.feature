
Feature: Edureka Resources Module

  Background:
    Given user opens the Edureka homepage


  @TC_01 @Positive
  Scenario: Verify clicking Resources opens the correct section

    When user clicks on Resources from the header menu

    Then the Resources page should open

    And the Resources page URL should be correct


  @TC_02 @Parameterized
  Scenario Outline: Verify Resources navigation on different layouts

    When user clicks Resources using "<layout>" layout

    Then the Resources page should open

    And the Resources option should be accessible

    Examples:
      | layout  |
      | desktop |
      | mobile  |


  @TC_03 @Negative
  Scenario: Verify Resources link does not redirect to an incorrect URL

    When user clicks on Resources from the header menu

    Then the user should remain on the official Edureka domain


  @TC_04 @Static
  Scenario: Verify Resources page heading is displayed correctly

    When user clicks on Resources from the header menu

    Then the Resources page heading should be visible

    And the Resources page heading should contain "learning" or "Blog"


  @TC_05 @DataDriven
  Scenario Outline: Verify error handling when Resources page cannot load

    When user navigates to Resources with "<condition>" network condition

    Then the Resources navigation request should fail with "<condition>"

    Examples:
      | condition |
      | offline   |
      | server 503 |
