Feature: TS_14 Verify tutorials and learning resources open successfully

  Background:
    Given user is on the Edureka Resources tutorials section


  @Res_M1_S4_TC01 @TC_01 @Positive
  Scenario: Verify available tutorials are displayed in the Resources section

    Then available tutorials and learning guides should be displayed clearly


  @Res_M1_S4_TC02 @TC_02 @Parameterized
  Scenario Outline: Verify clicking a tutorial opens the correct tutorial page

    When user clicks on the "<tutorial>" tutorial link

    Then the corresponding tutorial page for "<expectedTitle>" should open

    Examples:
      | tutorial         | expectedTitle |
      | DevOps Tutorial  | DevOps        |
      | Angular Tutorial | Angular       |
      | Hadoop Tutorial  | Hadoop        |


  @Res_M1_S4_TC02_DD @DataDriven
  Scenario Outline: Verify tutorial links from "<source>" data file open their respective pages

    When user opens and verifies all tutorial links from "<source>" test data

    Then every tutorial from "<source>" should load its respective tutorial page

    Examples:
      | source |
      | csv    |
      | excel  |


  @Res_M1_S4_TC03 @TC_03 @Static
  Scenario: Verify tutorial title and description are displayed correctly

    When user inspects the top section of the opened tutorial page

    Then the tutorial title and introductory description should be displayed accurately


  @Res_M1_S4_TC10 @TC_10 @Negative
  Scenario: Verify accessing an invalid tutorial URL does not crash the website

    When user navigates to the invalid tutorial URL

    Then the website should handle the invalid tutorial URL gracefully with a 404 page
