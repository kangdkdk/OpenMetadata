# KB Custom — DB 테이블 정리 (DDL + 샘플 데이터)

이 문서는 `_result/ingestion_api/` 파이프라인(itmeta, user, group, instance, kbreport)과
관련된 MySQL 테이블의 DDL과 샘플 데이터를 정리한 참고 문서입니다. 운영 변경 추적용 문서가
아니므로(그건 `KB-CUSTOM-NEW.md`/`KB-CUSTOM-MODIFIED.md`/`KB-CUSTOM-TEST.md` 참고) 필요할
때마다 갱신해서 씁니다.

실제 운영 DB에서 뽑은 값이 아니라, JSON Schema(`openmetadata-spec/`)와 `bootstrap/sql/schema/mysql.sql`
기준으로 구성한 **형식이 정확한 예시 데이터**입니다. `nameHash`/`fqnHash`/`tableFqnHash` 같은 해시
컬럼 값은 실제로는 MD5 해시이므로 예시에서는 자리만 채웠습니다.

---

## 1. itmeta → `table_entity` (Table/Column)

itmeta 파이프라인(`4_itmeta.py`)이 쓰는 테이블. **Column은 별도 테이블이 없고** `json.columns`
배열 안에 중첩되어 저장됩니다.

### DDL
```sql
CREATE TABLE `table_entity` (
  `id` varchar(36) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.id'))) STORED NOT NULL,
  `json` json NOT NULL,
  `updatedAt` bigint unsigned GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedAt'))) VIRTUAL NOT NULL,
  `updatedBy` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedBy'))) VIRTUAL NOT NULL,
  `deleted` tinyint(1) GENERATED ALWAYS AS (json_extract(`json`,_utf8mb4'$.deleted')) VIRTUAL,
  `fqnHash` varchar(768) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  `name` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.name'))) VIRTUAL NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `fqnHash` (`fqnHash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 샘플 데이터 (`json` 컬럼 내용 — 컬럼의 16개 KB 커스텀 메타데이터 필드 포함)
```json
{
  "id": "a1b2c3d4-0000-4000-8000-000000000001",
  "name": "CUSTOMER_MASTER",
  "fullyQualifiedName": "oracle_core_banking.CORE.CUSTOMER.CUSTOMER_MASTER",
  "displayName": "고객마스터",
  "tableType": "Regular",
  "service": { "id": "...", "type": "databaseService", "name": "oracle_core_banking" },
  "database": { "id": "...", "type": "database", "name": "CORE" },
  "databaseSchema": { "id": "...", "type": "databaseSchema", "name": "CUSTOMER" },
  "columns": [
    {
      "name": "CUST_ID",
      "displayName": "고객ID",
      "dataType": "VARCHAR",
      "dataTypeDisplay": "varchar(20)",
      "dataLength": 20,
      "ordinalPosition": 1,
      "description": "고객 식별자",
      "constraint": "PRIMARY_KEY"
    },
    {
      "name": "CUST_NM",
      "displayName": "고객명",
      "dataType": "VARCHAR",
      "dataTypeDisplay": "varchar(100)",
      "dataLength": 100,
      "ordinalPosition": 2
    }
  ],
  "extension": {
    "serverCodeKbCust": "SVR001",
    "serverNameKbCust": "코어뱅킹서버",
    "datasetSchemaKbCust": "CUSTOMER",
    "myDataYnKbCust": "Y",
    "externalDataYnKbCust": "N",
    "datasetOperationStatusKbCust": "운영중",
    "datasetCreateDateKbCust": "2020-01-15",
    "datasetUpdateDateKbCust": "2026-10-01",
    "retentionPeriodKbCust": "5년",
    "sensitiveDataYnKbCust": "Y",
    "encryptionYnKbCust": "Y",
    "dataOwnerDeptKbCust": "고객데이터팀",
    "dataOwnerEmployeeKbCust": "20190032",
    "dataStewardDeptKbCust": "데이터거버넌스팀",
    "dataStewardEmployeeKbCust": "20201188",
    "rowCountKbCust": 15234890
  },
  "version": 1.3,
  "updatedAt": 1762300800000,
  "updatedBy": "itmeta-sync",
  "deleted": false
}
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `id` | 엔티티 고유 UUID |
| `name` | 테이블명(영문) |
| `fullyQualifiedName` | 서비스.DB.스키마.테이블 전체 경로 |
| `displayName` | 테이블 한글명 — 사용자 화면에 노출되는 이름 |
| `tableType` | 테이블 종류 (Regular/View/External 등) |
| `service` | 소속 데이터베이스 서비스(커넥터) 참조 |
| `database` | 소속 Database 엔티티 참조 |
| `databaseSchema` | 소속 Schema 엔티티 참조 |
| `columns` | 컬럼 목록 (별도 테이블 없이 이 안에 중첩) |
| `columns[].name` | 컬럼명(영문) |
| `columns[].displayName` | 컬럼 한글명 |
| `columns[].dataType` | 컬럼 데이터타입 (VARCHAR, NUMBER 등 정규화된 값) |
| `columns[].dataTypeDisplay` | 원본 DB 기준 데이터타입 표시 문자열 |
| `columns[].dataLength` | 컬럼 길이/정밀도 |
| `columns[].ordinalPosition` | 테이블 내 컬럼 순서(원본 "순서" 필드) |
| `columns[].description` | 컬럼 설명 |
| `columns[].constraint` | 제약조건 (PRIMARY_KEY/UNIQUE/NOT_NULL 등) |
| `extension.serverCodeKbCust` | 원본 서버코드 (Oracle 인스턴스 식별자) |
| `extension.serverNameKbCust` | 서버명 |
| `extension.datasetSchemaKbCust` | 데이터셋이 속한 스키마명 |
| `extension.myDataYnKbCust` | 마이데이터 대상 여부 (Y/N) |
| `extension.externalDataYnKbCust` | 외부 제공 데이터 여부 (Y/N) |
| `extension.datasetOperationStatusKbCust` | 운영 상태 (운영중/중단 등) |
| `extension.datasetCreateDateKbCust` | 데이터셋 최초 생성일 |
| `extension.datasetUpdateDateKbCust` | 데이터셋 최종 변경일 |
| `extension.retentionPeriodKbCust` | 보존 기간 |
| `extension.sensitiveDataYnKbCust` | 민감정보 포함 여부 (Y/N) |
| `extension.encryptionYnKbCust` | 암호화 적용 여부 (Y/N) |
| `extension.dataOwnerDeptKbCust` | 데이터 소유 부서 |
| `extension.dataOwnerEmployeeKbCust` | 데이터 소유자 사번 |
| `extension.dataStewardDeptKbCust` | 데이터 관리(스튜어드) 부서 |
| `extension.dataStewardEmployeeKbCust` | 데이터 스튜어드 사번 |
| `extension.rowCountKbCust` | 테이블 행 수 |
| `version` | 엔티티 메타데이터 버전 |
| `updatedAt` | 최종 수정 시각 (Unix epoch ms) |
| `updatedBy` | 최종 수정 주체 |
| `deleted` | 소프트 삭제 여부 |

---

## 2. group → `team_entity` (HRIS 부서/조직)

`1_hris_group.py`가 `put_bulk`로 쓰는 테이블.

### DDL
```sql
CREATE TABLE `team_entity` (
  `id` varchar(36) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.id'))) STORED NOT NULL,
  `name` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.name'))) VIRTUAL NOT NULL,
  `json` json NOT NULL,
  `updatedAt` bigint unsigned GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedAt'))) VIRTUAL NOT NULL,
  `updatedBy` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedBy'))) VIRTUAL NOT NULL,
  `deleted` tinyint(1) GENERATED ALWAYS AS (json_extract(`json`,_utf8mb4'$.deleted')) VIRTUAL,
  `teamType` varchar(64) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.teamType'))) VIRTUAL NOT NULL,
  `nameHash` varchar(256) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nameHash` (`nameHash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### 샘플 데이터 (`json` 컬럼 — 부서 주소/팩스/연락처/브랜치코드 KB 커스텀 필드 포함)
```json
{
  "id": "b2c3d4e5-0000-4000-8000-000000000002",
  "name": "DEPT_0472",
  "fullyQualifiedName": "DEPT_0472",
  "displayName": "강남지점",
  "teamType": "Department",
  "parents": [{ "id": "...", "type": "team", "name": "서울영업본부" }],
  "children": [],
  "users": [],
  "extension": {
    "branchCodeKbCust": "0472",
    "deptAddressKbCust": "서울특별시 강남구 테헤란로 123",
    "deptFaxKbCust": "02-555-0472",
    "deptContactKbCust": "02-555-1472"
  },
  "version": 1.1,
  "updatedAt": 1762300800000,
  "updatedBy": "hris-sync",
  "deleted": false
}
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `id` | 엔티티 고유 UUID |
| `name` | 부서 코드(영문/숫자) |
| `fullyQualifiedName` | 부서 전체 경로 (이 엔티티는 name과 동일) |
| `displayName` | 부서 한글명 |
| `teamType` | 조직 유형 (Department/Division/Group 등) |
| `parents` | 상위 부서 참조 (조직 계층) |
| `children` | 하위 부서 참조 |
| `users` | 소속 임직원 참조 |
| `extension.branchCodeKbCust` | 지점/부서 코드 |
| `extension.deptAddressKbCust` | 부서 주소 |
| `extension.deptFaxKbCust` | 부서 팩스번호 |
| `extension.deptContactKbCust` | 부서 대표 연락처 |
| `version` | 엔티티 메타데이터 버전 |
| `updatedAt` | 최종 수정 시각 (Unix epoch ms) |
| `updatedBy` | 최종 수정 주체 |
| `deleted` | 소프트 삭제 여부 |

---

## 3. user → `user_entity` (HRIS 임직원)

`2_hris_user.py`가 `put_bulk` + diff-aware 업서트로 쓰는 테이블.

### DDL
```sql
CREATE TABLE `user_entity` (
  `id` varchar(36) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.id'))) STORED NOT NULL,
  `name` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.name'))) VIRTUAL NOT NULL,
  `email` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.email'))) VIRTUAL NOT NULL,
  `deactivated` varchar(8) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.deactivated'))) VIRTUAL,
  `json` json NOT NULL,
  `updatedAt` bigint unsigned GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedAt'))) VIRTUAL NOT NULL,
  `updatedBy` varchar(256) GENERATED ALWAYS AS (json_unquote(json_extract(`json`,_utf8mb4'$.updatedBy'))) VIRTUAL NOT NULL,
  `deleted` tinyint(1) GENERATED ALWAYS AS (json_extract(`json`,_utf8mb4'$.deleted')) VIRTUAL,
  `nameHash` varchar(256) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `nameHash` (`nameHash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

`name` = 사번(employee ID). `email`은 `@kb.datacatalog` 합성 도메인으로 통일돼 있고 화면에는
노출하지 않음(세션 초반 작업).

### 샘플 데이터 (`json` 컬럼 — 직급/직책/전화번호/담당업무 KB 커스텀 필드 포함)
```json
{
  "id": "c3d4e5f6-0000-4000-8000-000000000003",
  "name": "20190032",
  "fullyQualifiedName": "20190032",
  "displayName": "김민수",
  "email": "20190032@kb.datacatalog",
  "isAdmin": false,
  "isBot": false,
  "teams": [{ "id": "...", "type": "team", "name": "DEPT_0472" }],
  "roles": [{ "id": "...", "type": "role", "name": "KbEditor" }],
  "extension": {
    "kbTaskAssignmentName": "고객데이터 품질관리",
    "kbPositionKbCust": "과장",
    "kbExno": "02-555-1032"
  },
  "version": 1.4,
  "updatedAt": 1762300800000,
  "updatedBy": "hris-sync",
  "deleted": false
}
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `id` | 엔티티 고유 UUID |
| `name` | 사번(employee ID) — 로그인 아이디로도 사용 |
| `fullyQualifiedName` | 이 엔티티는 name과 동일 |
| `displayName` | 임직원 한글 이름 |
| `email` | `@kb.datacatalog` 합성 도메인 이메일 — 화면에는 노출하지 않음 |
| `isAdmin` | 관리자 여부 |
| `isBot` | 봇 계정 여부 |
| `teams` | 소속 부서(팀) 참조 |
| `roles` | 부여된 Role 참조 (KbReader/KbEditor/KbAnalyst/KbReportManager 등) |
| `extension.kbTaskAssignmentName` | 담당업무 |
| `extension.kbPositionKbCust` | 직급 (과장/차장 등) |
| `extension.kbExno` | 내선/전화번호 |
| `version` | 엔티티 메타데이터 버전 |
| `updatedAt` | 최종 수정 시각 (Unix epoch ms) |
| `updatedBy` | 최종 수정 주체 |
| `deleted` | 소프트 삭제 여부 |

---

## 4. instance → `instance_code_entity` (InstanceCode, KB 신규 엔티티)

### DDL
```sql
CREATE TABLE IF NOT EXISTS instance_code_entity (
    id VARCHAR(36) GENERATED ALWAYS AS (json ->> '$.id') STORED NOT NULL,
    name VARCHAR(256) GENERATED ALWAYS AS (json ->> '$.name') NOT NULL,
    nameHash VARCHAR(256) NOT NULL COLLATE ascii_bin,
    json JSON NOT NULL,
    updatedAt BIGINT UNSIGNED GENERATED ALWAYS AS (json ->> '$.updatedAt') NOT NULL,
    updatedBy VARCHAR(256) GENERATED ALWAYS AS (json ->> '$.updatedBy') NOT NULL,
    deleted BOOLEAN GENERATED ALWAYS AS (json -> '$.deleted') VIRTUAL,
    PRIMARY KEY (id),
    UNIQUE (nameHash),
    INDEX instance_code_name_index(name)
);
```

### 샘플 데이터
```json
{
  "id": "3f1a9c2e-5b7d-4e8a-9f0c-1d2e3f4a5b6c",
  "name": "PAYMENT_METHOD",
  "fullyQualifiedName": "PAYMENT_METHOD",
  "displayName": "결제수단코드",
  "codeGroup": "PAYMENT_METHOD",
  "codeGroupName": "결제수단코드",
  "codes": [
    { "codeValue": "01", "codeName": "신용카드", "registeredDate": "20200101", "sortOrder": 1 },
    { "codeValue": "02", "codeName": "계좌이체", "registeredDate": "20200101", "sortOrder": 2 },
    { "codeValue": "03", "codeName": "가상계좌", "registeredDate": "20210315", "sortOrder": 3 }
  ],
  "active": true,
  "version": 1.1,
  "updatedAt": 1762300800000,
  "updatedBy": "instance-sync",
  "deleted": false
}
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `id` | 엔티티 고유 UUID |
| `name` | 업무인스턴스식별자 (예: `PAYMENT_METHOD`) |
| `fullyQualifiedName` | 이 엔티티는 name과 동일 |
| `displayName` | 인스턴스 한글명 |
| `codeGroup` | 업무인스턴스식별자 (name과 동일 값을 가지는 원본 소스 필드) |
| `codeGroupName` | 인스턴스 한글명 (예: '결제수단코드') |
| `codes` | 이 인스턴스에 속한 코드값 목록 |
| `codes[].codeValue` | 코드값 (예: '01') |
| `codes[].codeName` | 코드값 한글명 (예: '신용카드') |
| `codes[].registeredDate` | 코드값 등록일 (yyyyMMdd) |
| `codes[].sortOrder` | 인스턴스 내 코드값 정렬 순서 |
| `active` | 이 인스턴스의 활성 여부 |
| `version` | 엔티티 메타데이터 버전 |
| `updatedAt` | 최종 수정 시각 (Unix epoch ms) |
| `updatedBy` | 최종 수정 주체 |
| `deleted` | 소프트 삭제 여부 |

---

## 5. kbreport → `report_project_entity` (ReportProject, KB 신규 엔티티)

### DDL
```sql
CREATE TABLE IF NOT EXISTS report_project_entity (
    id VARCHAR(36) GENERATED ALWAYS AS (json ->> '$.id') STORED NOT NULL,
    name VARCHAR(256) GENERATED ALWAYS AS (json ->> '$.name') NOT NULL,
    nameHash VARCHAR(256) NOT NULL COLLATE ascii_bin,
    json JSON NOT NULL,
    updatedAt BIGINT UNSIGNED GENERATED ALWAYS AS (json ->> '$.updatedAt') NOT NULL,
    updatedBy VARCHAR(256) GENERATED ALWAYS AS (json ->> '$.updatedBy') NOT NULL,
    deleted BOOLEAN GENERATED ALWAYS AS (json -> '$.deleted') VIRTUAL,
    PRIMARY KEY (id),
    UNIQUE (nameHash),
    INDEX report_project_name_index(name)
);
```

### 샘플 데이터
```json
{
  "id": "7a2b4c6d-8e0f-4a1b-9c3d-5e6f7a8b9c0d",
  "name": "monthly_card_usage_report",
  "fullyQualifiedName": "monthly_card_usage_report",
  "displayName": "카드이용내역 월간 보고서",
  "type": "Monthly",
  "queries": [
    { "query": "SELECT account_id, SUM(amount) FROM card_usage WHERE month = :month GROUP BY account_id" }
  ],
  "requestDeptKbCust": "리스크관리부",
  "requestEmployeeKbCust": "20231045",
  "itOwnerDeptKbCust": "데이터플랫폼팀",
  "itOwnerEmployeeKbCust": "20190032",
  "requestDateKbCust": "2026-03-10",
  "version": 1.2,
  "updatedAt": 1762300800000,
  "updatedBy": "20190032",
  "deleted": false
}
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `id` | 엔티티 고유 UUID |
| `name` | 보고서 프로젝트 식별자(영문) |
| `fullyQualifiedName` | 이 엔티티는 name과 동일 |
| `displayName` | 보고서 프로젝트 한글명 |
| `type` | 실행 주기 (Daily/Weekly/Monthly/Adhoc) |
| `queries` | 저장된 쿼리 목록 |
| `queries[].query` | 저장된 SQL 쿼리문 |
| `requestDeptKbCust` | 보고서를 요청한 부서 |
| `requestEmployeeKbCust` | 보고서를 요청한 담당자 사번 |
| `itOwnerDeptKbCust` | 이 보고서를 담당하는 IT 부서 |
| `itOwnerEmployeeKbCust` | IT 담당자 사번 |
| `requestDateKbCust` | 요청일 (yyyy-MM-dd) |
| `version` | 엔티티 메타데이터 버전 |
| `updatedAt` | 최종 수정 시각 (Unix epoch ms) |
| `updatedBy` | 최종 수정 주체 |
| `deleted` | 소프트 삭제 여부 |

---

## 6. 계좌/테이블 접근 권한 → `kb_account_table_access_kb_cust`

`5_account_access.py`가 매번 전체 truncate+reload 방식으로 쓰는 lookup 테이블 (엔티티 JSON
패턴이 아니라 순수 관계형 테이블 — 재수집/권한회수를 set 단위 SQL 한 번으로 처리하기 위함).

### DDL
```sql
CREATE TABLE IF NOT EXISTS kb_account_table_access_kb_cust (
    empId VARCHAR(64) NOT NULL,
    accountId VARCHAR(128) NOT NULL,
    tableFqn VARCHAR(768) NOT NULL,
    tableFqnHash VARCHAR(32) NOT NULL COLLATE ascii_bin,
    PRIMARY KEY (empId, accountId, tableFqnHash),
    INDEX kb_account_table_access_table_index (tableFqnHash)
);
```

### 샘플 데이터
```json
[
  { "empId": "20190032", "accountId": "ACC-001-882910", "tableFqn": "oracle_core_banking.CORE.CUSTOMER.CUSTOMER_MASTER", "tableFqnHash": "<MD5(tableFqn)>" },
  { "empId": "20190032", "accountId": "ACC-001-882910", "tableFqn": "oracle_core_banking.CORE.CUSTOMER.ACCOUNT_BALANCE", "tableFqnHash": "<MD5(tableFqn)>" },
  { "empId": "20231045", "accountId": "ACC-002-115530", "tableFqn": "oracle_core_banking.CORE.CARD.CARD_USAGE_HIST", "tableFqnHash": "<MD5(tableFqn)>" }
]
```

### 필드 설명
| 키 | 설명 |
|---|---|
| `empId` | 접근 권한을 부여받은 임직원 사번 |
| `accountId` | 권한이 부여된 계좌 ID |
| `tableFqn` | 접근 가능한 테이블의 전체 경로(FQN) |
| `tableFqnHash` | `tableFqn`의 MD5 해시 — 인덱싱/조회용 |

---

## 참고: 공용 인프라 테이블

| 테이블 | 용도 |
|---|---|
| `entity_extension` | 버저닝 히스토리, 앱 상태 등 — Custom Properties 값 자체는 위 각 엔티티의 `json.extension` 필드에 저장되고, 이 테이블은 그와 별개의 범용 보조 저장소 |
| `user_tokens` | 봇/개인 액세스 토큰 저장 |

---

## 실제 값으로 다시 뽑고 싶다면

위 샘플은 전부 **형식 예시**입니다. 실제 운영 데이터를 뽑으려면 로컬/운영 DB에 접속해서:
```sql
SELECT * FROM table_entity LIMIT 5;
SELECT * FROM team_entity LIMIT 5;
SELECT * FROM user_entity LIMIT 5;
SELECT * FROM instance_code_entity LIMIT 5;
SELECT * FROM report_project_entity LIMIT 5;
SELECT * FROM kb_account_table_access_kb_cust LIMIT 5;
```
로컬 Docker 스택을 띄워서 직접 조회해드릴 수도 있습니다 — 필요하시면 말씀해주세요.
