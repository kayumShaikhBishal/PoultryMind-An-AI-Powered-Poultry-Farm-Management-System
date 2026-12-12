// Drives the real UI (jsdom) against the real backend + database.
// Requires: MySQL loaded with `npm run setup-db`, backend on :5000, AI service on :5001.
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

jest.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="chart-line" />,
  Bar: () => <div data-testid="chart-bar" />,
  Doughnut: () => <div data-testid="chart-doughnut" />
}));

jest.setTimeout(30000);
const T = { timeout: 8000 };
const stamp = Date.now();
const iso = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.toISOString().slice(0, 10); };

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
  window.confirm = jest.fn(() => true);
  window.scrollTo = jest.fn();
});

async function signInDemo() {
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Email address'), 'demo@poultrymind.edu');
  await userEvent.type(screen.getByLabelText('Password'), 'Demo@1234');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'Farm Dashboard' }, T);
}
const go = async (name) => userEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name }));

test('day / night mode switches, is remembered, and reaches the whole app', async () => {
  localStorage.setItem('pm_theme', 'light');
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Switch to night mode' }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(localStorage.getItem('pm_theme')).toBe('dark');
  await userEvent.click(screen.getByRole('button', { name: 'Switch to day mode' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('pm_theme')).toBe('light');
});

test('theme toggle is also available inside the app and the choice survives a reload', async () => {
  localStorage.setItem('pm_theme', 'dark');
  await signInDemo();
  expect(document.documentElement.dataset.theme).toBe('dark');
  await userEvent.click(screen.getByRole('button', { name: 'Switch to day mode' }));
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('pm_theme')).toBe('light');
});

test('protected pages redirect to sign in when logged out', async () => {
  window.history.pushState({}, '', '/eggs');
  render(<App />);
  expect(await screen.findByLabelText('Email address')).toBeInTheDocument();
});

test('login rejects wrong credentials with a clear message', async () => {
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Email address'), 'demo@poultrymind.edu');
  await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert', {}, T)).toHaveTextContent('Invalid credentials');
});

test('registration validates input, then creates an account and opens the dashboard', async () => {
  window.history.pushState({}, '', '/register');
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Full name'), 'UI Tester');
  await userEvent.type(screen.getByLabelText('Farm name'), 'UI Farm');
  await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
  await userEvent.type(screen.getByLabelText(/Password/), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('valid email');
  await userEvent.clear(screen.getByLabelText('Email'));
  await userEvent.type(screen.getByLabelText('Email'), `ui_${stamp}@test.edu`);
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByRole('heading', { name: 'Farm Dashboard' }, T);
  expect(await screen.findByText('All clear. Nothing needs attention right now.', {}, T)).toBeInTheDocument();
});

test('demo dashboard shows real figures, notifications and activity', async () => {
  await signInDemo();
  expect(await screen.findByText('Estimated profit', {}, T)).toBeInTheDocument();
  expect(screen.getByText('Notifications & alerts')).toBeInTheDocument();
  expect((await screen.findAllByText(/Low stock|Missed task|AI alert/, {}, T)).length).toBeGreaterThan(0);
  // egg, feed and mortality trends are all bar charts now
  expect(screen.getAllByTestId('chart-bar').length).toBeGreaterThanOrEqual(3);
  // money is shown in Taka, with both the expense and the revenue pie charts
  expect(screen.getByText('Expenses by category')).toBeInTheDocument();
  expect(screen.getByText('Revenue by source')).toBeInTheDocument();
  expect(screen.getAllByTestId('chart-doughnut')).toHaveLength(2);
  expect(screen.getAllByText(/^Tk /).length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toMatch(/\$\s?\d/);
});

test('finance page: amounts are in Taka and shows expense and revenue pie charts', async () => {
  await signInDemo();
  await go('Expenses & Finance');
  expect(await screen.findByText('Revenue by source', {}, T)).toBeInTheDocument();
  expect(screen.getByText('Expenses by category')).toBeInTheDocument();
  expect(await screen.findAllByTestId('chart-doughnut', {}, T)).toHaveLength(2); // charts appear once the data has loaded
  expect(screen.getAllByLabelText('Amount (Tk)')).toHaveLength(2); // expense and revenue forms
  expect((await screen.findAllByText(/^Tk /, {}, T)).length).toBeGreaterThan(3);
  expect(document.body.textContent).not.toMatch(/\$\s?\d/);
});

test('egg production: add, edit and delete a record through the form', async () => {
  localStorage.clear();
  window.history.pushState({}, '', '/register');
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Full name'), 'Egg UI');
  await userEvent.type(screen.getByLabelText('Farm name'), 'Egg Farm');
  await userEvent.type(screen.getByLabelText('Email'), `egg_${stamp}@test.edu`);
  await userEvent.type(screen.getByLabelText(/Password/), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByRole('heading', { name: 'Farm Dashboard' }, T);

  await go('Egg Production');
  await screen.findByRole('heading', { name: 'Egg Production' });
  expect(await screen.findByText(/No records yet/, {}, T)).toBeInTheDocument();

  await userEvent.clear(screen.getByLabelText('Date'));
  await userEvent.type(screen.getByLabelText('Date'), iso(0));
  await userEvent.type(screen.getByLabelText('Eggs collected'), '3300');
  await userEvent.type(screen.getByLabelText('Damaged eggs'), '15');
  await userEvent.click(screen.getByRole('button', { name: 'Add production record' }));
  expect(await screen.findByText('Record added.', {}, T)).toBeInTheDocument();
  expect((await screen.findAllByText('3,300', {}, T)).length).toBeGreaterThan(0);

  await userEvent.click(screen.getAllByRole('button', { name: /Edit record/ })[0]);
  await userEvent.clear(screen.getByLabelText('Eggs collected'));
  await userEvent.type(screen.getByLabelText('Eggs collected'), '3400');
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByText('Changes saved.', {}, T)).toBeInTheDocument();
  expect((await screen.findAllByText('3,400', {}, T)).length).toBeGreaterThan(0);

  // server-side validation message reaches the user
  await userEvent.type(screen.getByLabelText('Eggs collected'), '10');
  await userEvent.type(screen.getByLabelText('Damaged eggs'), '99');
  await userEvent.click(screen.getByRole('button', { name: 'Add production record' }));
  expect(await screen.findByText(/cannot exceed eggs collected/, {}, T)).toBeInTheDocument();

  await userEvent.click(screen.getAllByRole('button', { name: /Delete record/ })[0]);
  expect(await screen.findByText('Record deleted.', {}, T)).toBeInTheDocument();
  expect(await screen.findByText(/No records yet/, {}, T)).toBeInTheDocument();
});

test('every module page opens for the demo user and shows its data', async () => {
  await signInDemo();
  const checks = [
    ['Flocks', 'Flock Records', /Batch A/],
    ['Egg Production', 'Production report', /3,/],
    ['Feed Consumption', 'Consumption by feed type', /Layer Mash Premium/],
    ['Mortality', 'Mortality report', /Mortality rate/],
    ['Inventory', 'Purchase history', /Newcastle Disease Vaccine/],
    ['Expenses & Finance', 'Revenue vs expenses', /Estimated profit/],
    ['Biosecurity Tracker', 'Compliance history by month', /Compliance rate/],
    ['My Profile', 'Account details', /Email/]
  ];
  for (const [link, heading, text] of checks) {
    await go(link);
    expect(await screen.findByText(heading, {}, T)).toBeInTheDocument();
    expect((await screen.findAllByText(text, {}, T)).length).toBeGreaterThan(0);
  }
});

test('inventory: add an item, see the low-stock flag, restock it, then delete it', async () => {
  const name = `UI Test Item ${stamp}`;
  await signInDemo();
  await go('Inventory');
  await userEvent.type(await screen.findByLabelText('Item name'), name);
  await userEvent.type(screen.getByLabelText('Stock quantity'), '2');
  await userEvent.type(screen.getByLabelText('Unit'), 'kg');
  await userEvent.clear(screen.getByLabelText('Low-stock threshold'));
  await userEvent.type(screen.getByLabelText('Low-stock threshold'), '5');
  await userEvent.clear(screen.getByLabelText('Total purchase price (Tk)'));
  await userEvent.type(screen.getByLabelText('Total purchase price (Tk)'), '10');
  await userEvent.click(screen.getByRole('button', { name: 'Add item' }));
  expect(await screen.findByText('Record added.', {}, T)).toBeInTheDocument();

  const rowOf = async () => (await screen.findAllByText(name, {}, T))[0].closest('tr'); // first match = inventory table
  expect(within(await rowOf()).getByText('Low stock')).toBeInTheDocument();
  await userEvent.click(within(await rowOf()).getByRole('button', { name: 'Restock' }));
  await userEvent.type(await screen.findByLabelText(/Quantity added/), '20');
  await userEvent.type(screen.getByLabelText('Total price (Tk)'), '8');
  await userEvent.click(screen.getByRole('button', { name: 'Confirm restock' }));
  expect(await screen.findByText(/Restocked\. New stock: 22/, {}, T)).toBeInTheDocument();
  await waitFor(async () => expect(within(await rowOf()).getByText('OK')).toBeInTheDocument(), T);
  expect((await screen.findAllByText(name)).length).toBeGreaterThanOrEqual(3); // list row + 2 purchase-history rows

  await userEvent.click(within(await rowOf()).getByRole('button', { name: /Delete record/ }));
  await waitFor(() => expect(screen.queryAllByText(name)).toHaveLength(0), T);
});

test('AI forecast: runs the model, labels actual vs predicted and explains the result', async () => {
  await signInDemo();
  await go('AI Egg Forecasting');
  await userEvent.clear(await screen.findByLabelText(/Forecast period/));
  await userEvent.type(screen.getByLabelText(/Forecast period/), '10');
  await userEvent.click(screen.getByRole('button', { name: 'Generate forecast' }));
  expect(await screen.findByText('Model confidence', {}, T)).toBeInTheDocument(); // only shown once a result exists
  expect(screen.getByText('Actual vs predicted production')).toBeInTheDocument();
  expect(screen.getByText('Predicted daily average')).toBeInTheDocument();
  expect(screen.getByText(/Fitted on 14 daily records/)).toBeInTheDocument();
  expect(within(screen.getByText('Predicted values').closest('.card')).getAllByRole('row')).toHaveLength(11);
});

test('AI forecast: a new farm with no data gets a clear insufficient-data message', async () => {
  window.history.pushState({}, '', '/register');
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Full name'), 'No Data');
  await userEvent.type(screen.getByLabelText('Farm name'), 'Empty Farm');
  await userEvent.type(screen.getByLabelText('Email'), `nodata_${stamp}@test.edu`);
  await userEvent.type(screen.getByLabelText(/Password/), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByRole('heading', { name: 'Farm Dashboard' }, T);
  await go('AI Egg Forecasting');
  await userEvent.click(await screen.findByRole('button', { name: 'Generate forecast' }));
  expect(await screen.findByText(/Insufficient historical data/, {}, T)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Add egg production records' })).toBeInTheDocument();
});

test('AI anomaly detection: shows alerts, the disclaimer, and lets you resolve one', async () => {
  await signInDemo();
  await go('AI Anomaly Detection');
  expect(await screen.findByText(/does NOT confirm disease/, {}, T)).toBeInTheDocument();
  expect((await screen.findAllByText(/Unusual drop in egg collection/, {}, T)).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Unusually high feed use/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/Higher than usual bird mortality/).length).toBeGreaterThan(0);
  const histCard = screen.getByText('Alert history').closest('.card');
  const resolve = (await within(histCard).findAllByRole('button', { name: 'Mark resolved' }))[0];
  await userEvent.click(resolve);
  await userEvent.click(within(histCard).getByRole('tab', { name: 'Resolved' }));
  expect((await within(histCard).findAllByText('Resolved', { selector: '.badge' }, T)).length).toBeGreaterThan(0);
  await userEvent.click(within(histCard).getByRole('tab', { name: 'Resolved' }));
  await userEvent.click(await within(histCard).findByRole('button', { name: 'Reopen' }));
});

test('feed simulator: compares plans live, shows formulas and the cheapest-is-not-best warning', async () => {
  await signInDemo();
  await go('Feed Cost Simulator');
  expect(await screen.findByText('Plan comparison', {}, T)).toBeInTheDocument();
  expect(await screen.findAllByText('Plan A - Premium Layer Mash', {}, T)).not.toHaveLength(0);
  expect(screen.getByText('Highest profit')).toBeInTheDocument();
  expect(screen.getByText('Lowest feed cost')).toBeInTheDocument();
  expect(screen.getByText(/cheapest feed is not automatically the best/)).toBeInTheDocument();
  expect(screen.getByText(/Total cost = feed cost \+ other costs/)).toBeInTheDocument();
  const before = screen.getAllByRole('row').map((r) => r.textContent).join('|');
  await userEvent.clear(screen.getByLabelText('Selling price per egg (Tk)'));
  await userEvent.type(screen.getByLabelText('Selling price per egg (Tk)'), '1');
  await waitFor(() => expect(screen.getAllByRole('row').map((r) => r.textContent).join('|')).not.toEqual(before));
});

test('biosecurity: add a repeating cleaning schedule and mark a task done', async () => {
  await signInDemo();
  await go('Biosecurity Tracker');
  await screen.findByText('Biosecurity Task', {}, T);
  await userEvent.type(screen.getByLabelText('Task'), 'Shed floor disinfection');
  await userEvent.selectOptions(screen.getByLabelText('Repeat (cleaning schedule)'), 'Weekly');
  await userEvent.clear(screen.getByLabelText(/Number of times/));
  await userEvent.type(screen.getByLabelText(/Number of times/), '3');
  await userEvent.click(screen.getByRole('button', { name: 'Add task' }));
  expect(await screen.findAllByText('Shed floor disinfection', {}, T)).toHaveLength(3);
  const row = screen.getAllByText('Shed floor disinfection')[0].closest('tr');
  await userEvent.click(within(row).getByRole('button', { name: 'Mark done' }));
  await waitFor(() => expect(within(screen.getAllByText('Shed floor disinfection')[0].closest('tr')).getByText('Completed')).toBeInTheDocument(), T);
  // clean up the three tasks we created
  for (let i = 0; i < 3; i += 1) {
    await userEvent.click(within(screen.getAllByText('Shed floor disinfection')[0].closest('tr')).getByRole('button', { name: /Delete record/ }));
    await waitFor(() => expect(screen.queryAllByText('Shed floor disinfection')).toHaveLength(2 - i), T);
  }
});

test('profile: updating the name shows in the header; sign out returns to login', async () => {
  window.history.pushState({}, '', '/register');
  render(<App />);
  await userEvent.type(await screen.findByLabelText('Full name'), 'Old Name');
  await userEvent.type(screen.getByLabelText('Farm name'), 'Old Farm');
  await userEvent.type(screen.getByLabelText('Email'), `prof_${stamp}@test.edu`);
  await userEvent.type(screen.getByLabelText(/Password/), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await screen.findByRole('heading', { name: 'Farm Dashboard' }, T);
  await go('My Profile');
  const name = await screen.findByLabelText('Full name');
  await userEvent.clear(name);
  await userEvent.type(name, 'New Name');
  await userEvent.click(screen.getByRole('button', { name: 'Save profile' }));
  expect(await screen.findByText('Profile updated.', {}, T)).toBeInTheDocument();
  expect(screen.getAllByText('New Name').length).toBeGreaterThan(0);
  await userEvent.click(screen.getByRole('button', { name: /Sign out/ }));
  expect(await screen.findByLabelText('Email address')).toBeInTheDocument();
  expect(localStorage.getItem('pm_token')).toBeNull();
});
