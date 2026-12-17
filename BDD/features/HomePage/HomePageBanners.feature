Feature: Check homepage banners and promotional sections

  @TS_21 @static
  Scenario: Check the homepage banner is shown
    Given user opens the Edureka homepage for banner checks
    Then the promotional banner should be visible

  @TS_22
  Scenario: Check the banner image is loaded
    Given user opens the Edureka homepage for banner checks
    Then the active banner image should be loaded

  @TS_23
  Scenario: Check banner text is shown
    Given user opens the Edureka homepage for banner checks
    Then banner text should be readable

  @TS_24
  Scenario: Check promotional sections are shown
    Given user opens the Edureka homepage for banner checks
    Then homepage promotional sections should be visible

  @TS_25 @parameterized
  Scenario Outline: Check a banner button opens the right page
    Given user opens the Edureka homepage for banner checks
    When user clicks the banner button for "<promotion>" with page "<expected_slug>"
    Then the promotion page URL should contain "<expected_slug>"

    Examples:
      | promotion       | expected_slug                                      |
      | AI Engineering  | /artificial-intelligence-certification-courses    |
      | Doctorate       | /online-doctorate-programs                         |
      | Generative AI   | /executive-programs/pgp-generative-ai-machine-learning-certification-training |

  @TS_26 @dynamic
  Scenario: Check all banner buttons have a destination
    Given user opens the Edureka homepage for banner checks
    Then every banner button should have a destination

  @TS_27 @dynamic
  Scenario: Check banner content fits on the page
    Given user opens the Edureka homepage for banner checks
    Then banner content should fit inside the banner

  @TS_30 @negative
  Scenario: Check the active banner has no broken image
    Given user opens the Edureka homepage for banner checks
    Then no broken image should show in the active banner

