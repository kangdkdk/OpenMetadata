-- KB custom: InstanceCode / ReportProject entities
CREATE TABLE IF NOT EXISTS instance_code_entity (
  id VARCHAR(36) GENERATED ALWAYS AS (json ->> 'id') STORED NOT NULL,
  name VARCHAR(256) GENERATED ALWAYS AS (json ->> 'name') STORED NOT NULL,
  nameHash VARCHAR(256) NOT NULL,
  json JSONB NOT NULL,
  updatedAt BIGINT GENERATED ALWAYS AS ((json ->> 'updatedAt')::bigint) STORED NOT NULL,
  updatedBy VARCHAR(256) GENERATED ALWAYS AS (json ->> 'updatedBy') STORED NOT NULL,
  deleted BOOLEAN GENERATED ALWAYS AS ((json ->> 'deleted')::boolean) STORED,
  PRIMARY KEY (id),
  UNIQUE (nameHash)
);
CREATE INDEX IF NOT EXISTS instance_code_name_index ON instance_code_entity USING btree (name);

CREATE TABLE IF NOT EXISTS report_project_entity (
  id VARCHAR(36) GENERATED ALWAYS AS (json ->> 'id') STORED NOT NULL,
  name VARCHAR(256) GENERATED ALWAYS AS (json ->> 'name') STORED NOT NULL,
  nameHash VARCHAR(256) NOT NULL,
  json JSONB NOT NULL,
  updatedAt BIGINT GENERATED ALWAYS AS ((json ->> 'updatedAt')::bigint) STORED NOT NULL,
  updatedBy VARCHAR(256) GENERATED ALWAYS AS (json ->> 'updatedBy') STORED NOT NULL,
  deleted BOOLEAN GENERATED ALWAYS AS ((json ->> 'deleted')::boolean) STORED,
  PRIMARY KEY (id),
  UNIQUE (nameHash)
);
CREATE INDEX IF NOT EXISTS report_project_name_index ON report_project_entity USING btree (name);

-- KB custom: account/table access grants, kept as a plain lookup table (not entity extension JSON)
-- so that re-ingesting HRIS data or revoking a single user's access is one set-based statement
-- instead of rewriting every table's (or every user's) extension JSON one at a time.
CREATE TABLE IF NOT EXISTS kb_account_table_access_kb_cust (
  empId VARCHAR(64) NOT NULL,
  accountId VARCHAR(128) NOT NULL,
  tableFqn VARCHAR(768) NOT NULL,
  tableFqnHash VARCHAR(32) NOT NULL,
  PRIMARY KEY (empId, accountId, tableFqnHash)
);
CREATE INDEX IF NOT EXISTS kb_account_table_access_table_index ON kb_account_table_access_kb_cust USING btree (tableFqnHash);
