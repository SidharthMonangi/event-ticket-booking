-- Integration tests run against their own database so they can truncate tables freely
-- without touching development data.
CREATE DATABASE booking_test OWNER booking;
