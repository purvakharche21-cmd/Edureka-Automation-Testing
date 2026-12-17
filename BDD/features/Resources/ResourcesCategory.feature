Feature: Edureka Resource Categories Module

  Background:
    Given user opens the Edureka Resources page


  @TC_01 @Positive
  Scenario: Verify all available resource categories are displayed

    Then all available resource categories should be displayed

    And all resource category names should be visible


  @TC_02 @Parameterized
  Scenario Outline: Verify each resource category has a proper name

    Then the resource category "<category>" should be displayed with a valid name

    Examples:
      | category        |
      | DevOps          |
      | Data Science    |
      | Cloud Computing |
      | AI              |
      | Programming     |


  @TC_05 @Static
  Scenario: Verify resource category descriptions are displayed correctly

    When user opens resource category landing sections

    Then the resource category descriptions and summary text should be displayed clearly


  @TC_07 @DataDriven
  Scenario Outline: Verify all visible resource category links navigate correctly

    When user verifies and navigates category links from "<source>" test data

    Then every category link from "<source>" should load its respective page

    Examples:
      | source |
      | json   |
      | csv    |
      | excel  |


  @TC_10 @Negative
  Scenario: Verify invalid resource category URL handling

    When user navigates to an invalid resource category URL

    Then a 404 Not Found page should be displayed with navigation links intact
