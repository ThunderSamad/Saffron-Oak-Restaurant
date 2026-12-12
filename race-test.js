
const url = 'http://localhost:3000/api/reservations';

const customers = [
  {
    name: 'Race Test Customer A',
    email: 'racea@test.com',
    phone: '9876500091',
    date: '2026-11-29',
    time: '13:00',
    guests: 2
  },
  {
    name: 'Race Test Customer B',
    email: 'raceb@test.com',
    phone: '9876500092',
    date: '2026-11-29',
    time: '13:00',
    guests: 2
  }
];

async function book(customer) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(customer)
  });

  const data = await response.json();

  return {
    status: response.status,
    customer: customer.name,
    table: data.table?.number || null,
    message: data.message || 'Booking response received'
  };
}

async function runTest() {
  console.log('Starting simultaneous booking test...');

  const results = await Promise.all(
    customers.map(customer => book(customer))
  );

  console.table(results);

  const successful = results.filter(r => r.status === 201);
  const assignedTables = successful.map(r => r.table);

  if (
    successful.length === 2 &&
    new Set(assignedTables).size === 2
  ) {
    console.log('PASS: Both customers received different tables.');
  } else {
    console.log('CHECK RESULT: Review the responses above.');
  }
}

runTest().catch(console.error);
