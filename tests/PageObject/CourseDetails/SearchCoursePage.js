/**
 * SearchCoursePage holds Playwright locators for the Edureka homepage course search overlay,
 * search results, no-results counsellor fallback, and "Drop us your query" form.
 */
class SearchCoursePage {
  /**
   * @param {import('playwright').Page} page
   */
  constructor(page) {
    this.page = page;

    // Homepage Search Course trigger
    this.searchTriggerCandidates = [
      this.page.locator('.navbar_search_bx__1IWnI'),
      this.page.locator('.navbar_search_click_bx__1k065'),
      this.page.locator('span:has-text("Search courses")'),
      this.page.getByText(/^search courses$/i)
    ];

    // Search overlay modal & search input
    this.searchOverlayModal = this.page.locator('.searchelasticoverlay_modalsearch_content__2kk4a');
    this.searchInputCandidates = [
      this.page.locator('#search-input'),
      this.page.locator('input[name="search"][type="search"]'),
      this.searchOverlayModal.getByPlaceholder(/search courses/i)
    ];

    // Positive search results ("Courses Matching ...")
    this.searchResultsHeadingCandidates = [
      this.page.locator('.searchelasticfilterdata_title__1eE_m'),
      this.searchOverlayModal.getByText(/courses matching/i)
    ];

    this.searchResultContainerCandidates = [
      this.page.locator('.searchelasticfilterdata_bx_search_result__1iIaf'),
      this.page.locator('.searchelasticfilterdata_search_field_data__1YuyM')
    ];

    this.searchResultItems = this.page.locator(
      '.searchelasticfilterdata_bx_search_result__1iIaf a, ' +
        '.searchelasticfilterdata_bx_search_result__1iIaf button:has-text("KNOW MORE"), ' +
        '.searchelasticfilterdata_bx_search_result__1iIaf [class*="card" i]'
    );

    // Negative / no-results view & counsellor option
    this.noResultsContainer = this.page.locator('.searchfilterdata_search_field_nodata__30Prs');

    this.invalidSearchMessageCandidates = [
      this.page.locator('.searchfilterdata_usersearch_input__2p0fy'),
      this.noResultsContainer.getByText(/we did not understand your query/i)
    ];

    this.counsellorOptionCandidates = [
      this.page.locator('.searchfilterdata_titile__35FHH'),
      this.noResultsContainer.getByText(/or,\s*share it with a course counsellor/i)
    ];

    // "Drop us your query" form (scoped to the search overlay modal, not the homepage floating widget)
    this.dropQueryForm = this.page.locator('div[role="dialog"].modal.show form:has(#duqFormTextarea)');

    this.dropQueryHeadingCandidates = [
      this.page.locator('.searchfilterdata_title__3WUh5:has-text("Drop us your query")'),
      this.dropQueryForm.getByText(/drop us your query/i)
    ];

    this.queryTextareaCandidates = [
      this.dropQueryForm.locator('#duqFormTextarea'),
      this.dropQueryForm.locator('textarea[name="query"]'),
      this.dropQueryForm.getByPlaceholder(/type your query here/i)
    ];

    this.mobileInputCandidates = [
      this.dropQueryForm.locator('#duqFormPhoneNumber'),
      this.dropQueryForm.locator('input[name="phone"]'),
      this.dropQueryForm.getByPlaceholder(/enter phone number/i)
    ];

    this.emailInputCandidates = [
      this.dropQueryForm.locator('#duqFormEmail-noSearchDUQ'),
      this.dropQueryForm.locator('input[name="email"]'),
      this.dropQueryForm.getByPlaceholder(/enter your email/i)
    ];

    this.sendToCounsellorBtnCandidates = [
      this.dropQueryForm.locator('button[type="submit"]'),
      this.dropQueryForm.getByRole('button', { name: /send to (the )?course counsellor/i })
    ];

    this.formDomErrorLocator = this.dropQueryForm.locator(
      '.searchfilterdata_error_msg__m5nUz, [class*="error_msg" i], .invalid-feedback'
    );

    // Confirmation / thank-you indicators after valid query submission
    this.thankYouConfirmationCandidates = [
      this.page.getByText(/thank you|we will get back to you|query.*submitted/i),
      this.page.locator('h1, h2, [class*="thank" i]')
    ];
  }
}

module.exports = SearchCoursePage;
