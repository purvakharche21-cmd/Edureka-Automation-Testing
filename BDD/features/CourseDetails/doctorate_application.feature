@doctorate @edureka
Feature: Edureka Online Doctorate Program Application Form
  As an Edureka user and QA tester
  I want to submit the European Global MS in Data Science and AI application form
  So that valid applications succeed and invalid inputs show proper validation messages

  @doctorate-positive 
  Scenario: TC01 - Submit Online Doctorate application form with valid details
    Given the user is logged into Edureka using configured credentials
    When the user clicks on "All Courses"
    And the user selects "Online Doctorate Program"
    And the user opens "European Global MS in Data Science and AI"
    And the user clicks on "Apply Now"
    Then the Doctorate application form should be displayed
    When the user enters Doctorate application details:
      | Name  | Email                 | Mobile     | Qualification | Experience |
      | TestUser | qa.user@example.com | 2025550100 | Bachelor's    | 0-1 Years  |
    And the user submits the Doctorate application form
    Then the application success message "Thank you For Showing Interest! We Will Get Back To You Soon" should be displayed

  @doctorate-json
  Scenario: Execute Doctorate application test records from JSON file
    Given the user is logged into Edureka using configured credentials
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes all Doctorate application records from "JSON" data source
    Then all Doctorate data-driven records should match their expected outcomes

  @doctorate-excel
  Scenario: Execute Doctorate application test records from Excel workbook
    Given the user is logged into Edureka using configured credentials
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes all Doctorate application records from "Excel" data source
    Then all Doctorate data-driven records should match their expected outcomes

  @doctorate-outline @positive
  Scenario: Data-driven positive Doctorate application using a DataTable
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes the following Doctorate applications using DataTable:
      | TestCaseID | Scenario          | Name  | Email                 | Mobile     | Qualification | Experience | ExpectedResult  | TestType |
      | TC01       | Valid application | TestUser | qa.user@example.com | 2025550100 | Bachelor's    | 0-1 Years  | Success message | Positive |
    Then all Doctorate data-driven records should match their expected outcomes

  @doctorate-outline @negative
  Scenario: Data-driven negative Doctorate applications using a DataTable
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes the following Doctorate applications using DataTable:
      | TestCaseID | Scenario              | Name      | Email                 | Mobile     | Qualification | Experience | ExpectedResult                   | TestType |
      | TC02       | Invalid name          | TestUser@123 | qa.user@example.com | 2025550100 | High School   | 2-3 Years  | Please enter a valid name        | Negative |
      | TC03       | Invalid email         | TestUser     | invalid_email         | 2025550100 | Master's      | 4-6 Years  | Browser email validation         | Negative |
      | TC04       | Invalid mobile        | TestUser     | qa.user@example.com | abc        | Bachelor's    | 0-1 Years  | Only numeric values are allowed. | Negative |
      | TC05       | Missing qualification | TestUser     | qa.user@example.com | 2025550100 | Empty         | 0-1 Years  | Please select highest education  | Negative |
    Then all Doctorate data-driven records should match their expected outcomes

  @doctorate-datatable
  Scenario: Execute Doctorate application test cases using Cucumber DataTable
    Given the user is logged into Edureka using configured credentials
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes the following Doctorate applications using DataTable:
      | TestCaseID | Scenario              | Name      | Email                 | Mobile     | Qualification | Experience | ExpectedResult                   | TestType |
      | TC01       | Valid application     | TestUser     | qa.user@example.com | 2025550100 | Bachelor's    | 0-1 Years  | Success message                  | Positive |
      | TC02       | Invalid name          | TestUser@123 | qa.user@example.com | 2025550100 | High School   | 2-3 Years  | Please enter a valid name        | Negative |
      | TC04       | Invalid mobile        | TestUser     | qa.user@example.com | abc        | Bachelor's    | 0-1 Years  | Only numeric values are allowed. | Negative |
      | TC05       | Missing qualification | TestUser     | qa.user@example.com | 2025550100 | Empty         | 0-1 Years  | Please select highest education  | Negative |
    Then all Doctorate data-driven records should match their expected outcomes

  @doctorate-close 
  Scenario: Additional Negative - Invalid name "TestUser@1234" and close application form
    Given the user is logged into Edureka using configured credentials
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user enters "TestUser@1234" as the applicant name
    And the user enters the remaining Doctorate application details:
      | Email                 | Mobile     | Qualification | Experience |
      | qa.user@example.com | 2025550100 | Bachelor's    | 0-1 Years  |
    And the user submits the Doctorate application form
    Then the application success message should not be displayed
    But the application validation message "Please enter a valid name" should be displayed
    When the user clicks the close X button on the Doctorate application form
    Then the Doctorate application form should be closed
    But the user remains on the European Global MS in Data Science and AI course page

  @doctorate-excel-ref
  Scenario: Execute Doctorate application test cases from Excel sheets and cell references
    Given the user is logged into Edureka using configured credentials
    Given the user navigates to the European Global MS in Data Science and AI application form
    When the user executes Doctorate applications from Excel using DataTable:
      | fileName                               | sheetName           | cellRef |
      | DoctorateApplicationTestData.xlsx      | ApplicationTestData | A2      |
      | DoctorateApplicationTestData.xlsx      | NegativeTestData    | A2, A4  |
      | DoctorateApplicationSecondaryData.xlsx | PositiveCases       | A2      |
      | DoctorateApplicationSecondaryData.xlsx | NegativeCases       | A2, A3  |
    Then all Doctorate data-driven records should match their expected outcomes

