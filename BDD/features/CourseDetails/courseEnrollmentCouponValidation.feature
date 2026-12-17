@scenario3 @courseEnrollment
Feature: Scenario 3 - Data-Driven Course Enrollment and Coupon Code Validation

  As an Edureka user and QA tester
  I want to verify course enrollment details using Excel data and coupon validation using JSON data
  So that I can ensure enrollment details are validated correctly and invalid coupons are rejected

  Background:
    Given the user is logged into Edureka using configured credentials

  # --------------------------------------------------
  # POSITIVE TEST CASE 1 - VALID ENROLLMENT DETAILS
  # --------------------------------------------------

   @TC_ENROLL_001
  Scenario: Verify enrollment with valid email and mobile number - Record 1
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_001"
    Then the enrollment details should be accepted successfully

  # --------------------------------------------------
  # POSITIVE TEST CASE 2 - SECOND VALID ENROLLMENT DETAILS
  # --------------------------------------------------

   @TC_ENROLL_002
  Scenario: Verify enrollment with a second valid mobile number - Record 2
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_002"
    Then the enrollment details should be accepted successfully

  # --------------------------------------------------
  # NEGATIVE TEST CASE 3 - INVALID EMAIL
  # --------------------------------------------------

  @TC_ENROLL_003
  Scenario: Verify validation message for invalid email address
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_003"
    Then the enrollment validation message from Excel should be displayed for test case "TC_ENROLL_003"
    But the user should remain on the enrollment details form
    And the user should not proceed to the payment page

  # --------------------------------------------------
  # NEGATIVE TEST CASE 4 - MOBILE NUMBER WITH EXCESS DIGITS
  # --------------------------------------------------

  @TC_ENROLL_004
  Scenario: Verify validation message for mobile number containing excess digits
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_004"
    Then the enrollment validation message from Excel should be displayed for test case "TC_ENROLL_004"
    But the user should remain on the enrollment details form
    And the user should not proceed to the payment page

  # --------------------------------------------------
  # NEGATIVE TEST CASE 5 - ALPHABETIC MOBILE NUMBER
  # --------------------------------------------------

  @TC_ENROLL_005
  Scenario: Verify validation message for alphabetic mobile number
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_005"
    Then the enrollment validation message from Excel should be displayed for test case "TC_ENROLL_005"
    But the user should remain on the enrollment details form
    And the user should not proceed to the payment page

  # --------------------------------------------------
  # NEGATIVE TEST CASE 6 - INVALID OR EXPIRED COUPON
  # --------------------------------------------------

   @TC_COUPON_001
  Scenario: Verify rejection of invalid or expired coupon code
    When the user clicks on "All Courses"
    And the user selects "Artificial Intelligence"
    And the user opens "Advanced Certification in Agentic AI Engineering"
    Then the Advanced Certification in Agentic AI Engineering course page should be displayed
    When the user clicks on "Enroll Now"
    Then the "Please confirm your details" form should be displayed
    When the user submits enrollment details from Excel for test case "TC_ENROLL_001"
    Then the enrollment details should be accepted successfully
    When the user proceeds through the course enrollment workflow
    Then the "2. Batch Selection & Offers" section should be displayed
    And the Edureka payment page should be loaded and visible
    When the user expands the coupon section
    And the user applies the coupon code from JSON for test case "TC_COUPON_001"
    Then the coupon validation message from JSON should be displayed for test case "TC_COUPON_001"
    But the user should not receive a coupon discount
    And the user captures the coupon validation screenshot "Scenario3_Invalid_Coupon_Validation.png"
