fetch("http://localhost:5173/api/superadmin/billing-stats")
  .then(res => res.json())
  .then(data => console.log(data))
  .catch(err => console.error(err));
