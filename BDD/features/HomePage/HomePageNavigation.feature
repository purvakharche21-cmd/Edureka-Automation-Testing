Feature: Verify header navigation menus work correctly

  @TC_221 @static
  Scenario: Check All Courses option is visible in the header navigation
    Given user is on the Edureka home page
    Then the "All Courses" menu option should be visible in header

  @TC_225 @parameterized
  Scenario: Check clicking All Courses redirects to courses page
    Given user is on the Edureka home page
    When user clicks on "All Courses" link in header
    Then page URL should contain "/all-courses"

  @TC_227 @dynamic
  Scenario: Check Resources dropdown menu displays options on click
    Given user is on the Edureka home page
    When user opens the "Resources" dropdown menu
    Then dropdown menu options should be displayed

  @TC_228 @datadriven
  Scenario Outline: Check header navigation links do not open broken pages
    Given user is on the Edureka home page
    When user clicks on "<menu_link>" link in header
    Then the opened page should load properly with "<expected_slug>"

    Examples:
      | menu_link               | expected_slug                               |
      | All Courses             | /all-courses                                |
      | Corporate Training      | /corporate-training                         |
      | Artificial Intelligence | /artificial-intelligence-certification-courses |
      | Online MBA              | /online-mba                                 |

  @TC_231 @negative @json
  Scenario: Check invalid phone numbers from JSON data
    Given user is on the Edureka home page
    When user checks invalid query details from JSON data
    Then each invalid query should show a phone error
    But the query should not be submitted

  @TC_231 @negative @excel
  Scenario: Check invalid phone numbers from Excel data
    Given user is on the Edureka home page
    When user checks invalid query details from Excel data:
      | fileName                | sheetName | cellRef |
      | negativeQueryData.xlsx  | Sheet1    | A3      |
      | negativeQueryData.xlsx  | Sheet2    | A4      |
      | negativeQueryData2.xlsx | Sheet1    | A2      |
      | negativeQueryData2.xlsx | Sheet2    | A4      |
    Then each invalid query should show a phone error
    But the query should not be submitted