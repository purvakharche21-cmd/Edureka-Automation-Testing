Feature: Hire from Edureka Recruitment Enquiry Form

  @TC_252 @parameterized
  Scenario Outline: Verify Hire from Edureka form validation
    Given user is on the Edureka homepage
    When user navigates to the Work With Us section
    And user clicks on "Hire from Edureka"
    Then the Hire from Edureka form should be displayed
    When user fills the recruitment form with "<jobDetails>", "<salaryDetails>", "<locationDetails>", "<contactDetails>"
    And user submits the recruitment form
    Then "<expectedResult>" should be displayed

    Examples:
      | jobDetails        | salaryDetails  | locationDetails | contactDetails | expectedResult            |
      | Valid job details | Valid salary   | Valid location  | Valid contact  | Successful submission     |
      | Valid job details | Valid salary   | Valid location  | Valid contact  | Successful submission     |
      | Empty job details | Valid salary   | Valid location  | Valid contact  | Required field validation |
      | Valid job details | Invalid salary | Valid location  | Valid contact  | Salary validation error   |
      | Valid job details | Valid salary   | Empty location  | Valid contact  | Required field validation |
