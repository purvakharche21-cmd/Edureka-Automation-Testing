// Test data used by Playwright TestScript and reference for Cucumber scenarios
module.exports = {
  baseUrl: 'https://www.edureka.co',
  staticMenuOption: 'All Courses',
  dropdownMenu: 'Resources',
  navigationLinks: [
    { name: 'All Courses', slug: '/all-courses' },
    { name: 'Corporate Training', slug: '/corporate-training' },
    { name: 'Artificial Intelligence', slug: '/artificial-intelligence-certification-courses' },
    { name: 'Online MBA', slug: '/online-mba' }
  ],
  negativeQueryData: {
    query: 'na',
    phone: '00000000000',
    email: 'aniketw@gmail.com',
    expectedError: 'Please enter a valid mobile number.'
  }
};
