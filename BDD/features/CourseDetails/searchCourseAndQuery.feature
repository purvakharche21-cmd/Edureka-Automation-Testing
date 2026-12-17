@scenario4 @searchCourse @courseCounsellor
Feature: Scenario 4 - Search Course and Drop Your Query

  As an Edureka user
  I want to search for courses and submit my queries to a course counsellor
  So that I can find relevant courses and get assistance when required

  # --------------------------------------------------
  # POSITIVE TEST CASE 1 - SEARCH COURSE
  # --------------------------------------------------

  @TC_SEARCH_001
  Scenario: Verify course search with a valid search keyword
    Given the user is on the Edureka homepage without logging in
    When the user opens the Search Course option
    And the user enters "AI" in the course search field
    Then the course search results should display "Courses Matching AI"
    And the user closes the browser

  # --------------------------------------------------
  # NEGATIVE TEST CASE 2 - INVALID SEARCH KEYWORD
  # --------------------------------------------------

  @TC_SEARCH_002
  Scenario: Verify course search with an invalid search keyword
    Given the user is on the Edureka homepage without logging in
    When the user opens the Search Course option
    And the user enters "hdftjy" in the course search field
    Then the message "We did not understand your query "hdftjy". Please change your query." should be displayed
    And the option "Or, share it with a course counsellor" should be displayed
    When the user selects "Or, share it with a course counsellor"
    Then the "Drop us your query" form should be displayed
    When the user enters "hello No any query" in the query field
    And the user enters mobile number "20255501000"
    And the user enters email "qa.user@example.com"
    And the user clicks the "Send to the Course Counsellor" button
    Then the mobile validation message "Please enter a valid mobile number." should be displayed
    And the query form should handle the invalid mobile number

  # --------------------------------------------------
  # NEGATIVE TEST CASE 3 - BLANK QUERY
  # --------------------------------------------------

  @TC_QUERY_001
  Scenario: Verify validation when the query field is blank
    Given the user is on the Edureka homepage without logging in
    When the user opens the Search Course option
    And the user enters "hdftjy" in the course search field
    Then the option "Or, share it with a course counsellor" should be displayed
    When the user selects "Or, share it with a course counsellor"
    Then the "Drop us your query" form should be displayed
    When the user leaves the query field blank
    And the user enters mobile number "2025550100"
    And the user enters email "qa.user@example.com"
    And the user clicks the "Send to the Course Counsellor" button
    Then the query validation message "Mandatory query" should be displayed
    But the query should not be submitted successfully

  # --------------------------------------------------
  # NEGATIVE TEST CASE 4 - ALPHABETIC MOBILE NUMBER
  # --------------------------------------------------

  @TC_QUERY_002
  Scenario: Verify validation for alphabetic mobile number
    Given the user is on the Edureka homepage without logging in
    When the user opens the Search Course option
    And the user enters "hdftjy" in the course search field
    Then the option "Or, share it with a course counsellor" should be displayed
    When the user selects "Or, share it with a course counsellor"
    Then the "Drop us your query" form should be displayed
    When the user enters "no nay" in the query field
    And the user enters mobile number "hjgdshgf"
    And the user enters email "qa.user@example.com"
    And the user clicks the "Send to the Course Counsellor" button
    Then the mobile validation message "Only numeric values are allowed." should be displayed
    And the query form should handle the invalid mobile number
    But the query should not be submitted successfully

  # --------------------------------------------------
  # POSITIVE TEST CASE 5 - VALID QUERY SUBMISSION
  # --------------------------------------------------

  @TC_QUERY_003
  Scenario: Verify successful query submission with valid details
    Given the user is on the Edureka homepage without logging in
    When the user opens the Search Course option
    And the user enters "hdftjy" in the course search field
    Then the option "Or, share it with a course counsellor" should be displayed
    When the user selects "Or, share it with a course counsellor"
    Then the "Drop us your query" form should be displayed
    When the user enters "Regarding Course" in the query field
    And the user enters mobile number "2025550100"
    And the user enters email "qa.user@example.com"
    And the user clicks the "Send to the Course Counsellor" button
    Then the query should be submitted successfully
