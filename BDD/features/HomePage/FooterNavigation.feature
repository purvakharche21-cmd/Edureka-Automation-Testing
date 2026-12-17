Feature: Check the Edureka footer

  @TC_241 @static
  Scenario: Check the footer is shown
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then the footer should be visible

  @TC_242
  Scenario: Check company details are shown in the footer
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then company details should be visible

  @TC_243
  Scenario: Check footer links can be opened
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then footer links should have a destination

  @TC_244 @parameterized
  Scenario Outline: Check a footer link opens the right page
    Given user is on Edureka homepage for footer checks
    When user clicks the footer link "<link_name>"
    Then page URL should contain "<expected_slug>"

    Examples:
      | link_name        | expected_slug          |
      | Contact Us       | /contact-us            |
      | Privacy Policy   | /privacy-policy        |

  @TC_245
  Scenario: Check social icons are shown
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then social icons should be visible

  @TC_246 @dynamic
  Scenario: Check social icons have links
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then each social icon should have a link

  @TC_247
  Scenario: Check copyright details are shown
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then copyright details should be visible

  @TC_250 @negative
  Scenario: Check social icons do not open the wrong sites
    Given user is on Edureka homepage for footer checks
    When user goes to the footer
    Then social icons should not point to the wrong sites


