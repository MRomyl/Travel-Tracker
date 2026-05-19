import express from "express";
import bodyParser from "body-parser";
import pg from "pg";

// Database connection configuration
const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "world",
  password: "Function4",
  port: 5432,
});

db.connect();

const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

async function checkVisited() {
  const results = await db.query("SELECT country_code FROM visited_countries"); // Query to get visited countries
  let countries = []; // Array to store visited country codes
  results.rows.forEach((country) => {
    countries.push(country.country_code);
  }); // Loop through query results and add country codes to the array
  console.log(results.rows);
  return countries;
};

async function getVisitedCountryNames() {
  const result = await db.query(`
    SELECT country_name
    FROM countries
    JOIN visited_countries
    ON countries.country_code = visited_countries.country_code
  `);

  let visitedCountries = [];
  result.rows.forEach((country) => {
    visitedCountries.push(country.country_name);
  });

  return visitedCountries;
}

app.get("/", async (req, res) => {
  const countries = await checkVisited();
  const visited_Countries = await getVisitedCountryNames();
  res.render("index.ejs", { 
    countries: countries, 
    total: countries.length,
    visitedCountries: visited_Countries,
   }); // Render the index.ejs template with the visited countries and total count
});


app.post("/add", async (req, res) => {
  const input = req.body["country"];

  try { // Try to find the country code for the input country name

    const result = await db.query("SELECT country_code FROM countries WHERE LOWER(country_name) LIKE '%' || $1 || '%';", [input.toLowerCase()]);

    const data = result.rows[0];
    const countryCode = data.country_code;

    try { // Try to insert the country code into the visited_countries table

      await db.query("INSERT INTO visited_countries (country_code) VALUES ($1)", [countryCode]);
      res.redirect("/");

    } catch (err) { // Handle error if the country code is already in the visited_countries table

        console.log(err);
        const countries = await checkVisited();
        res.render("index.ejs", {
          countries: countries,
          total: countries.length,
          error: "Country has already been added.",
        });

    }
  } catch (err) { // Handle error if the input country name does not exist in the countries table

    console.log(err);
    const countries = await checkVisited();
    res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      error: "Country does not exist, Try again.",
    });

  }
});

app.post("/delete", async (req, res) => {
  const input = req.body["country"];

  try {
    // Find the country code that matches the country name from the form.
    const result = await db.query(
      "SELECT country_code FROM countries WHERE LOWER(country_name) LIKE '%' || $1 || '%';",
      [input.toLowerCase()]
    );

    const countryCode = result.rows[0].country_code;

    // Delete the country from the visited countries table.
    const deleteResult = await db.query(
      "DELETE FROM visited_countries WHERE country_code = $1",
      [countryCode]
    );

    // If no row was deleted, the country was not highlighted on the map.
    if (deleteResult.rowCount === 0) {
      const countries = await checkVisited();
      res.render("index.ejs", { 
        countries: countries,
        total: countries.length,
        error: "Country is not highlighted on map.",
       });
    } else {
      res.redirect("/");
    }

  } catch (err) { // Handle error if the input country name does not exist in the countries table

    console.log(err);
    const countries = await checkVisited();
    res.render("index.ejs", {
      countries: countries,
      total: countries.length,
      error: "Country does not exist, Try again.",
    });

  }
})

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
