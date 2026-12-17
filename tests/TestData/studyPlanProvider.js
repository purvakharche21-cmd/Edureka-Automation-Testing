/**
 * studyPlanProvider.js
 * JavaScript test-data provider for multi-day valid Study Plan datasets (TC04).
 */
const validMultiDaySchedules = [
  {
    name: 'Dataset 1 - Weekday & Sunday Mix',
    days: [
      { day: 'Monday', from: '07:00 AM', to: '09:00 AM' },
      { day: 'Wednesday', from: '08:00 PM', to: '10:00 PM' },
      { day: 'Sunday', from: '08:00 AM', to: '10:00 AM' }
    ]
  },
  {
    name: 'Dataset 2 - Midweek Evenings & Mornings',
    days: [
      { day: 'Tuesday', from: '09:00 AM', to: '11:00 AM' },
      { day: 'Thursday', from: '06:00 PM', to: '08:00 PM' }
    ]
  },
  {
    name: 'Dataset 3 - Weekend Schedule',
    days: [
      { day: 'Saturday', from: '09:00 AM', to: '11:00 AM' },
      { day: 'Sunday', from: '04:00 PM', to: '06:00 PM' }
    ]
  }
];

function getValidStudyPlanDatasets() {
  return validMultiDaySchedules.map((dataset) => ({
    ...dataset,
    days: dataset.days.map((entry) => ({ ...entry }))
  }));
}

module.exports = {
  validMultiDaySchedules,
  getValidStudyPlanDatasets
};
