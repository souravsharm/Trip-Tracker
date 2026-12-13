-- Run only for a new database. Does not delete or reseed data.
CREATE TABLE IF NOT EXISTS users (
 id SERIAL PRIMARY KEY, name VARCHAR(15) UNIQUE NOT NULL, color VARCHAR(15)
);
CREATE TABLE IF NOT EXISTS visited_countries (
 id SERIAL PRIMARY KEY, country_code CHAR(2) NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), UNIQUE (country_code, user_id)
);
