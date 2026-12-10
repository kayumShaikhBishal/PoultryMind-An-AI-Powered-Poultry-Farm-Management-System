export const money = (n) =>
  'Tk ' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n) => Number(n || 0).toLocaleString();

// Today's date in the user's local time zone (YYYY-MM-DD)
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const errMsg = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response) return err.response.data?.message || fallback;
  return 'Cannot reach the server. Make sure the backend is running on port 5000.';
};
