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

app.get("/", async (req, res) => {
  const countries = await checkVisited();
  res.render("index.ejs", { countries: countries, total: countries.length }); // Render the index.ejs template with the visited countries and total count
});


app.post("/add", async (req, res) => {
  const input = req.body["country"];

  try { // Try to find the country code for the input country name

    const result = await db.query("SELECT country_code FROM countries WHERE country_name = $1", [input]);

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

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
