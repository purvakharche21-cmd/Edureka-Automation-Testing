Feature: TS_15 Verify resource links redirect users to the correct pages

  Background:
    Given user is on the Edureka Resources links page


  @Res_M3_S5_TC01 @TC_01 @Static
  Scenario: Verify resource links are clickable

    Then all visible resource links should be active and clickable


  @Res_M3_S5_TC02 @TC_02 @Positive
  Scenario: Verify clicking an e-book link opens the correct resource page

    When user clicks the E-book resource link

    Then the corresponding E-book resource page should open


  @Res_M3_S5_TC04 @TC_04 @Parameterized
  Scenario Outline: Verify resource links open the correct destination page

    When user clicks on the "<linkLabel>" resource link

    Then the resource destination page should contain "<expectedUrlPart>" in URL and "<expectedTitle>" in title

    Examples:
      | linkLabel | expectedUrlPart | expectedTitle |
      | Webinars  | /webinars       | Webinars      |
      | Ebook     | /blog/ebook     | Ebook         |
      | Community | /community      | Community     |


  @Res_M3_S5_TC09 @TC_09 @DataDriven
  Scenario Outline: Verify resource links from "<source>" data redirect only to authorized Edureka pages

    When user verifies all resource destination links from "<source>" test data

    Then every resource link from "<source>" should remain on Edureka and load cleanly

    Examples:
      | source |
      | json   |
      | csv    |
      | excel  |


  @Res_M3_S5_TC10 @TC_10 @Negative
  Scenario: Verify invalid resource URLs do not display unexpected content

    When user navigates to the invalid resource URL

    Then the application should display a standard 404 page without unexpected content
