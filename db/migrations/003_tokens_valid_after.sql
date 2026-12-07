-- "Sign out everywhere": login tokens (JWTs) are stateless, so changing your
-- password used to leave every other device logged in until its token
-- expired. Now each user has a cut-off time, and the API rejects any token
-- issued before it. Changing the password (or "Sign out other devices")
-- moves the cut-off to now. NULL = no cut-off yet.
ALTER TABLE users ADD COLUMN tokens_valid_after TIMESTAMP;
