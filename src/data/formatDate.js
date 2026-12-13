export const formatDate = (date) =>
  date ? date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '[Date]';
