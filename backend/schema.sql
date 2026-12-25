CREATE TABLE IF NOT EXISTS ingredients (
 name text PRIMARY KEY, unit text NOT NULL
);
CREATE TABLE IF NOT EXISTS aliases (
 alias text PRIMARY KEY, ingredient text NOT NULL REFERENCES ingredients
);
CREATE TABLE IF NOT EXISTS recipes (
 name text PRIMARY KEY, minutes integer NOT NULL CHECK(minutes>0),
 servings integer NOT NULL CHECK(servings>0), steps text NOT NULL
);
CREATE TABLE IF NOT EXISTS recipe_items (
 recipe text REFERENCES recipes, ingredient text REFERENCES ingredients,
 position integer NOT NULL, amount integer NOT NULL CHECK(amount>0),
 PRIMARY KEY(recipe, ingredient)
);
