# KB Custom - New Files Manifest

공식 코드베이스에 없던 완전히 새로운 파일(신규 생성) 목록입니다. 기존 파일 수정 이력은
`KB-CUSTOM-MODIFIED.md` 참고.

**신규 파일 명명 규칙**: 확장자 앞에 `-kb-cust` 접미사를 붙입니다 (예: `foo-kb-cust.ts`).
과거엔 `.kb-cust.`(점 2개) 규칙을 썼으나, 커넥션 스키마 JSON에서 `datamodel-code-generator`가
그 형태를 잘못 파싱해 인제스천 이미지 빌드를 깨뜨리는 문제가 있어 `-kb-cust`(하이픈)로
변경했습니다. **단, `openmetadata-spec/.../connections/**` 아래 다른 스키마가 `$ref`하는
커넥션 스키마 JSON 파일은 `-kb-cust`도 동일한 codegen 실패를 일으켜(2026-08-11 재현/수정,
`KB-CUSTOM-MODIFIED.md` v4 참고) `_kb_cust`(언더스코어)를 씁니다** — 예:
`sybaseConnection_kb_cust.json`. codegen 자체는 `.json` 스키마 파일만 처리하지만, 같은
커넥터의 생성된 `.ts` 타입 파일도 파일명을 맞춰 함께 `_kb_cust`로 리네임했습니다(필수는
아니고 가독성 목적).

**Java 예외**: public 클래스명은 파일명과 정확히 일치해야 하고 Java 식별자에는 하이픈도 점도
쓸 수 없어 `-kb-cust`를 그대로 쓸 수 없습니다. 대신 구두점 없는 CamelCase 접미사를 붙입니다 —
`FooKbCust.java` (클래스명 `FooKbCust`). 이름만으로는 하이픈 버전보다 눈에 덜 띄니 반드시 이
파일에 기록해서 추적하세요.

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-spec/src/main/resources/json/schema/entity/services/connections/database/sybaseConnection_kb_cust.json` | Sybase 커넥터 - 연결 스키마 |
| v1 | `openmetadata-ui/src/main/resources/ui/src/generated/entity/services/connections/database/sybaseConnection_kb_cust.ts` | 위 스키마의 TypeScript 타입 |
| v1 | `openmetadata-ui/src/main/resources/ui/src/assets/img/service-icon-sybase-kb-cust.png` | Sybase 정사각형 공식 로고 |
| v2 | `openmetadata-spec/src/main/resources/json/schema/entity/services/connections/database/tiberoConnection_kb_cust.json` | Tibero 커넥터 - 연결 스키마 |
| v2 | `openmetadata-ui/src/main/resources/ui/src/generated/entity/services/connections/database/tiberoConnection_kb_cust.ts` | 위 스키마의 TypeScript 타입 |
| v2 | `openmetadata-ui/src/main/resources/ui/src/assets/img/service-icon-tibero-kb-cust.png` | Tibero 정사각형 공식 로고 |
| v3 | `openmetadata-spec/src/main/resources/json/schema/entity/services/connections/database/db2UDBConnection_kb_cust.json` | DB2 UDB 커넥터 - 연결 스키마 |
| v3 | `openmetadata-ui/src/main/resources/ui/src/generated/entity/services/connections/database/db2UDBConnection_kb_cust.ts` | 위 스키마의 TypeScript 타입 |
| v3 | `openmetadata-ui/src/main/resources/ui/src/assets/img/service-icon-db2udb-kb-cust.png` | DB2 UDB 정사각형 공식 로고 |

## 신규 엔티티: InstanceCodes/ReportProject 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-spec/src/main/resources/json/schema/entity/data/instanceCode-kb-cust.json` | InstanceCode 엔티티 스키마 |
| v1 | `openmetadata-spec/src/main/resources/json/schema/api/data/createInstanceCode-kb-cust.json` | InstanceCode 생성 API 스키마 |
| v1 | `openmetadata-service/.../jdbi3/InstanceCodeRepositoryKbCust.java` | InstanceCode 리포지토리 |
| v1 | `openmetadata-service/.../resources/data/InstanceCodeMapperKbCust.java` | InstanceCode 생성 요청 매퍼 |
| v1 | `openmetadata-service/.../resources/data/InstanceCodeResourceKbCust.java` | InstanceCode REST 리소스 (`/v1/instanceCodes`) |
| v1 | `openmetadata-service/.../search/indexes/InstanceCodeIndexKbCust.java` | InstanceCode 검색 인덱스 |
| v1 | `openmetadata-spec/.../elasticsearch/{en,jp,ru,zh}/instance_code_index_mapping.json` | InstanceCode ES 매핑 |
| v1 | `openmetadata-spec/src/main/resources/json/schema/entity/data/reportProject_kb_cust.json` | ReportProject 엔티티 스키마 |
| v1 | `openmetadata-spec/src/main/resources/json/schema/api/data/createReportProject-kb-cust.json` | ReportProject 생성 API 스키마 |
| v1 | `openmetadata-service/.../jdbi3/ReportProjectRepositoryKbCust.java` | ReportProject 리포지토리 |
| v1 | `openmetadata-service/.../resources/data/ReportProjectMapperKbCust.java` | ReportProject 생성 요청 매퍼 |
| v1 | `openmetadata-service/.../resources/data/ReportProjectResourceKbCust.java` | ReportProject REST 리소스 (`/v1/reportProjects`) |
| v1 | `openmetadata-service/.../search/indexes/ReportProjectIndexKbCust.java` | ReportProject 검색 인덱스 |
| v1 | `openmetadata-spec/.../elasticsearch/{en,jp,ru,zh}/report_project_index_mapping.json` | ReportProject ES 매핑 |
| v2 | `openmetadata-ui/.../generated/entity/data/instanceCode-kb-cust.ts` | InstanceCode TypeScript 타입 |
| v2 | `openmetadata-ui/.../generated/api/data/createInstanceCode-kb-cust.ts` | InstanceCode 생성 요청 TypeScript 타입 |
| v2 | `openmetadata-ui/.../rest/instanceCodeAPI-kb-cust.ts` | InstanceCode REST 클라이언트 |
| v2 | `openmetadata-ui/.../pages/InstanceCodePage/InstanceCodeDetailsPage-kb-cust.tsx` | InstanceCode 상세 페이지 |
| v2 | `openmetadata-ui/.../generated/entity/data/reportProject_kb_cust.ts` | ReportProject TypeScript 타입 |
| v2 | `openmetadata-ui/.../generated/api/data/createReportProject-kb-cust.ts` | ReportProject 생성 요청 TypeScript 타입 |
| v2 | `openmetadata-ui/.../rest/reportProjectAPI-kb-cust.ts` | ReportProject REST 클라이언트 |
| v2 | `openmetadata-ui/.../pages/ReportProjectPage/ReportProjectDetailsPage-kb-cust.tsx` | ReportProject 상세 페이지 |
| v6 | `openmetadata-ui/.../pages/ReportProjectPage/ReportProjectQueryModal-kb-cust.tsx` | 쿼리 추가/수정 모달 |
| v7 | `openmetadata-ui/.../pages/InstanceCodePage/InstanceCodeListPage-kb-cust.tsx` | 코드그룹별 카드 목록 |
| v7 | `openmetadata-ui/.../pages/InstanceCodePage/InstanceCodeGroupDetailsPage-kb-cust.tsx` | 그룹 내 코드 표 뷰 |
| v7 | `openmetadata-ui/.../pages/ReportProjectPage/ReportProjectListPage-kb-cust.tsx` | 연도별 카드 목록 |
| v7 | `openmetadata-ui/.../pages/ReportProjectPage/ReportProjectYearDetailsPage-kb-cust.tsx` | 연도 내 ReportProject 목록 |
| v7 | `openmetadata-ui/.../utils/ReportProjectUtils-kb-cust.ts` | `updatedAt` 기반 연도 추출 유틸 |

## 신규 기능: 테이블 컬럼 메타데이터 확장 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../components/common/CustomPropertyTable/InstanceCodePopoverValue-kb-cust.tsx` | 컬럼 목록/커스텀 속성 패널에서 인스턴스명 클릭 시 InstanceCode 상세를 보여주는 팝오버 |

## 신규 기능: 테이블 데이터셋 정보 패널 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../components/Database/SchemaTable/DatasetInfoPanel-kb-cust.tsx` | Schema 탭에서 설명과 컬럼 목록 사이에 표시되는 "데이터셋 정보"/"데이터셋 운영 정보" 요약 패널 |
| v1 | `openmetadata-ui/.../components/Database/SchemaTable/ChangeHistoryModal-kb-cust.tsx` | "테이블 변경이력" 조회 클릭 시 뜨는 정렬 가능한 이력 표 모달 |

## 신규 기능: 테이블 인덱스 탭 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../pages/TableDetailsPageV1/TableIndexTab-kb-cust.tsx` | Schema 탭과 활동 피드 및 작업 탭 사이의 신규 "테이블 인덱스" 탭 — 인덱스별 컬럼을 rowSpan으로 묶어 표시 |

## 신규 기능: InstanceCode 담당자 표시 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../utils/InstanceCodeOwnerUtils-kb-cust.ts` | InstanceCode description에 박아둔 "empId\|type" 담당자 목록/정의/표준구분 라벨 파싱 유틸 |
| v1 | `openmetadata-ui/.../components/common/OwnerAvatarGroup/OwnerAvatarGroup-kb-cust.tsx` | 실제 User 아바타 + 팝오버로 담당자 목록을 보여주는 공용 컴포넌트(InstanceCode/ReportProject 공용, 개수 많으면 "더보기") |

## 신규 기능: Team 부서 연락처 표시 라인

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../components/Settings/Team/TeamDetails/TeamContactInfo-kb-cust.tsx` | Team 상세 화면에 extension의 주소/팩스번호/브랜치코드/연락처를 표시 |

## 신규 기능: Team 계층 시각화 (그래프/지도)

| 버전 | 파일 | 기능 |
|---|---|---|
| v2 | `openmetadata-ui/.../components/Settings/Team/TeamDetails/TeamOrgChart-kb-cust.tsx` | Team 메인 페이지 "계층" 뷰 — reactflow 기반 수직 인덴트 트리, 노드별 온디맨드 하위팀 로딩, 펼침 상태를 sessionStorage에 유지 |
| v2 | `openmetadata-ui/.../components/Settings/Team/TeamDetails/TeamMap-kb-cust.tsx` | Team 메인 페이지 "지도" 뷰 — 하위 부서의 extension.kbDvsnAddr 주소를 키워드 매칭해 남한 약식 SVG 지도 위에 배치, 클릭 시 TeamOrgChart로 해당 부서 계층 표시(Modal) |

## 신규 기능: KB APC SSO 전용 인증 (이메일 없는 폐쇄망 + 사번 기반 SSO 로그인만 허용)

표준 OIDC/SAML이 아닌 KB 내부 APC SSO(리다이렉트+티켓 검증 프로토콜)를 위한 전용
`AuthServeletHandler` 구현. `AuthServeletHandlerFactory`가 `kbApcSsoConfiguration.enabled=true`일
때 provider enum과 무관하게 이 핸들러로 라우팅(`provider`는 프런트 로그인 버튼 표시용으로만
`custom-oidc`를 그대로 사용 — 기존 `LazyGenericAuthenticator`/`/auth/callback` 플로우를 그대로
재사용하므로 **프런트엔드 코드 변경은 0건**).

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-service/.../config/KbApcSsoConfigurationKbCust.java` | `conf/openmetadata.yaml`의 `kbApcSsoConfiguration` 블록을 바인딩하는 POJO (authUrl/agentId/경로/필드명 등) |
| v1 | `openmetadata-service/.../security/auth/KbApcSsoAuthServletHandlerKbCust.java` | ①~④ 로그인 리다이렉트, ⑦ 콜백 수신, ⑧~⑨ secureToken을 APC에 서버-투-서버 POST로 재검증 후 사번으로 기존 User 조회(자가가입 없음, 미존재 사번은 거부)해 JWT 발급 |

## 신규 기능: 사용자 프로필 "조회 가능 테이블" 탭 + 테이블 상세 접근표시 아이콘

v1은 유저당 접근 가능 테이블 목록을 `extension.kbAccountsKbCust`에 JSON 문자열(계정→테이블 FQN
배열)로 통째로 저장했으나, 유저 2만명·유저당 테이블 최대 1만건 규모에서 (a) User PUT payload가
수 MB로 커져 HRIS 적재가 느려지고 (b) 테이블 상세 페이지를 열 때마다 그 유저의 전체 blob을
내려받아야 해서 v2에서 전용 조회 테이블(`kb_account_table_access_kb_cust`, 아래 백엔드 신규
파일 참고)로 분리. User/Table 어느 쪽 엔티티의 extension에도 다대다 관계를 넣지 않음 — 유저
삭제/권한회수가 `DELETE WHERE empId=?` 한 줄이 되고, HRIS 재적재도 set-based bulk insert
한 번이 됨.

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `openmetadata-ui/.../components/DataAssets/TableAccessIndicator-kb-cust.tsx` | 테이블 상세 페이지 헤더에 현재 로그인 유저의 접근 가능 여부를 초록 체크/회색 잠금 아이콘으로 표시 (admin은 항상 허용) |
| v2 | `openmetadata-service/.../jdbi3/KbAccountTableAccessDaoKbCust.java` | `kb_account_table_access_kb_cust` 조회 테이블에 대한 Jdbi DAO — 전체 삭제, 사번 단위 삭제, 배치 삽입, 사번별 목록/카운트, 단건 접근 여부 체크 |
| v2 | `openmetadata-service/.../resources/teams/KbAccountTableAccessResourceKbCust.java` | `PUT /api/v1/kbAccountTableAccess/sync`(admin 전용, 청크 단위 bulk 적재), `GET /user/{empId}`(페이지네이션), `GET /check`(단건 접근 체크) |
| v2 | `openmetadata-ui/.../rest/kbAccountTableAccessAPI-kb-cust.ts` | 위 3개 엔드포인트의 프런트 REST 클라이언트 |
| v2 | `openmetadata-ui/.../components/Settings/Users/UsersProfile/UserAccessibleTables-kb-cust.tsx` | (v1에서 재작성) `extension.kbAccountsKbCust` blob 파싱 대신 `GET /user/{empId}`를 페이지네이션 호출해 계정/테이블 표로 표시 |
| v2 | `openmetadata-ui/.../components/DataAssets/TableAccessIndicator-kb-cust.tsx` | (v1에서 재작성) 유저 전체 extension을 내려받던 방식 대신 `GET /check` 단건 호출로 변경 |
| v2 | `bootstrap/sql/migrations/native/1.13.3/{mysql,postgres}/schemaChanges.sql` | `kb_account_table_access_kb_cust` 테이블 생성 (empId/tableFqnHash 인덱스) |
| v3 | `openmetadata-ui/.../components/DataAssets/DataAssetsHeader/DataAssetsHeader.interface.ts`, `DataAssetsHeader.component.tsx` | (코어 파일) 선택적 `extraHeaderContent?: ReactNode` prop 추가 — Owner/Tier/보존기관/인증 다음, 기존 `{extraInfo}` 바로 뒤에 Divider와 함께 렌더링. 다른 엔티티 타입에는 영향 없음(prop 안 넘기면 아무것도 안 그림) |
| v3 | `openmetadata-ui/.../components/DataAssets/TableAccessIndicator-kb-cust.tsx` | (v2에서 재작성) 아이콘 단독 표시 대신, 다른 헤더 항목(인증 등)과 같은 "라벨+값" 레이아웃으로 변경 — "조회 권한" 라벨 + "있음"(초록)/"없음"(회색) Tag. 테이블 상세 헤더 아래 별도 줄이 아니라 Owner/Tier/인증과 같은 줄, 그 오른쪽에 위치 |
| v3 | `openmetadata-ui/.../pages/TableDetailsPageV1/TableDetailsPageV1.tsx` | `<TableAccessIndicator>`를 헤더 아래 별도 `<div>`로 렌더링하던 것에서, `<DataAssetsHeader extraHeaderContent={...}>`로 전달하도록 변경 |
| v3 | `openmetadata-ui/src/main/resources/ui/src/locale/languages/*.json` | `label.view-permission`/`label.granted`/`label.not-granted` 키 추가(전체 로케일 동기화, ko-kr은 "조회 권한"/"있음"/"없음") |

## 신규 기능: 매일 돌리는 전체 적재 파이프라인을 `_result/ingestion_api/`로 통합 (메모리/속도 고려)

Teams → Users(+정책/역할) → InstanceCode → Table → 계정/권한 grant 5단계를 순서대로 실행하는
daily batch. 각 단계는 별도 서브프로세스로 실행(`run_daily_batch.py`)해서 피크 메모리가
단계 사이에 누적 안 되게 하고, 오케스트레이터(Airflow 등)에 단계별로 걸어두면 task 타임아웃도
단계 단위로 받음. 단계별 변경감지(diff) 적용 여부 판단: InstanceCode/Table은 원래 있던 SHA-1
시그니처 diff를 그대로 사용(이미 최적), User는 20000명+ 규모라 diff가 의미있어서 신규 추가,
Teams는 수가 적어(수백) 항상 전체 upsert가 더 단순하고 비용 차이 없음, 계정/권한 grant는
원본 Oracle 쿼리에 변경시각 컬럼이 없어 diff해도 Oracle 읽기 비용이 그대로라 전체
truncate+재적재 유지(서버 쪽 `ON DUPLICATE KEY UPDATE`가 사실상 no-op 쓰기로 처리).
구 `1_setup_policies_and_properties.py`/`2_upsert_users.py`/`3_sync_account_access.py`
3분할 버전은 이 폴더로 대체되어 삭제.

| 버전 | 파일 | 기능 |
|---|---|---|
| v1 | `_result/ingestion_api/run_daily_batch.py` | 5단계를 순서대로 서브프로세스 실행하는 오케스트레이터. `--state-dir`(영속 볼륨 필수), `--stop-after`/`--skip-until`로 부분 실행 지원 |
| v1 | `_result/ingestion_api/1_hris_group.py` | Teams 적재 (기존 `hris_group_to_openmetadata.py` 그대로, 수가 적어 diff 불필요) |
| v1 | `_result/ingestion_api/2_hris_user.py` | 커스텀 속성+정책/역할 생성과 User upsert를 합치고, SHA-1 시그니처 기반 변경분만 PUT하도록 신규 추가 |
| v1 | `_result/ingestion_api/3_instance.py` | InstanceCode 적재 (기존 `instance_to_openmetadata.py` 그대로, 이미 diff 보유) |
| v1 | `_result/ingestion_api/4_itmeta.py` | Table/Column 적재 (기존 `itmeta_to_openmetadata.py` 그대로, 이미 diff 보유) |
| v1 | `_result/ingestion_api/5_account_access.py` | 계정/권한 grant 동기화, 반드시 4단계 이후 실행 (기존 `3_sync_account_access.py`를 이름만 변경) |
| v1 | `_result/ingestion_api/hris_common.py` | 공용 인프라 + 범용 시그니처 diff 헬퍼(`build_signature`/`open_state_db`/`load_state_signatures`/`save_state_signatures`) 추가 |
| v2 | `_result/ingestion_api/4_itmeta.py` | Table PUT을 `put_many`(N개 동시 개별 PUT)에서 OpenMetadata 코어의 네이티브 `PUT /tables/bulk` 엔드포인트(`OMClient.put_bulk`) 호출로 변경 — 서버가 부모/존재여부 조회를 배치 전체에 대해 1회만 수행(기존엔 PUT마다 개별 DB 왕복)하고 신규 생성은 실제 배치 INSERT를 탐 (`EntityRepository.bulkCreateOrUpdateEntitiesSequential` 확인). 응답의 `failedRequest[].request`가 케이스에 따라 FQN 문자열 또는 전체 payload 객체로 달라지는 걸 로컬 테스트로 발견해 `_bulk_request_fqn()`으로 양쪽 다 처리 |
| v3 | `openmetadata-service/.../resources/teams/UserMapperKbCust.java` | `UserUtil.getUser()`를 `EntityMapper<User,CreateUser>` 인터페이스에 맞춰 감싸는 어댑터 — `/users/bulk`가 코어의 범용 `processBulkRequest`를 그대로 재사용하기 위해 필요 |
| v3 | `openmetadata-service/.../resources/teams/UserResource.java` | `PUT /users/bulk` 추가 (OpenMetadata 코어엔 원래 없음) — admin 전용(단일 PUT과 달리 본인 수정 허용 안 함, `processBulkRequest`의 범용 권한체크가 "admin만 isAdmin/isBot 설정 가능" 특례를 재현 못 하므로 엔드포인트 전체를 admin 전용으로 막아 우회), 배치에 `isBot=true`가 하나라도 있으면 전체 요청 거부(봇은 `createOrUpdateBotUser`의 별도 셋업이 필요해 범용 bulk 경로로 처리하면 안 됨) |
| v3 | `openmetadata-service/.../resources/teams/TeamResource.java` | `PUT /teams/bulk` 추가 (OpenMetadata 코어엔 원래 없음) — 기존 `mapper` 필드 그대로 재사용해 `processBulkRequest` 호출 |
| v3 | `_result/ingestion_api/hris_common.py`, `_result/ingestion_api/1_hris_group.py` | `OMClient.put_bulk()` 추가 — User/Team 모두 `put_many`(N PUT) 대신 위 신규 bulk 엔드포인트를 쓰도록 `2_hris_user.py`/`1_hris_group.py`의 upsert 호출부 교체 |
| v4 | `_result/ingestion_api/hris_common.py` | 소스에서 사라진 엔티티를 정리하는 공용 인프라 추가: `OMClient.delete_by_name()`(soft delete 기본, 실패해도 예외 안 던지고 False만 반환 — best-effort 정리 루프가 항목 하나 실패로 전체가 죽으면 안 됨), `prune_stale()`(이전 실행에서 동기화한 키 집합 - 이번 실행에서 본 키 집합 = 삭제 대상), `delete_state_keys()` |
| v4 | `_result/ingestion_api/1_hris_group.py`/`2_hris_user.py`/`3_instance.py`/`4_itmeta.py` | 매일 전체 동기화 시 소스(HRIS 파일/Oracle)에서 사라진 Team/User/InstanceCode/Table을 OpenMetadata에서도 정리(기본 soft delete, `--hard-delete-stale`로 영구삭제 선택 가능, `--no-prune`으로 끌 수 있음). Team은 자식이 남아있는 부모는 `recursive=False`라 삭제 실패하고 로그만 남김(계층 깨짐 방지). Table(itmeta)은 `--server-code` 단독 사용이나 `--limit` 사용 시 부분 커버리지라 자동으로 `--no-prune` 강제(경고 출력) — 안 그러면 이번 실행 범위 밖 테이블이 전부 "삭제된 것"으로 오인됨. 계정/권한 grant(5번)는 이미 매번 `resetBeforeInsert`로 전체 truncate+재적재라 별도 작업 불필요 |
| v5 | `_result/ingestion_api/4_itmeta.py` | `--split-by-server` 중간에 죽었을 때(OOM 등) 처음부터 다시 돌리지 않고 이어서 돌릴 수 있도록 `--skip-first-n-servers <N>` 추가 — `fetch_distinct_server_codes()`가 항상 `ORDER BY 1`로 반환하는 결정적 순서를 이용해 앞의 N개 서버코드를 건너뛰고 N+1번째부터 재개. 이것도 부분 커버리지라 `--server-code`/`--limit`와 동일하게 `--no-prune`을 자동 강제하도록 가드 확장 |

## 관리자 사용자 전환 프론트엔드 UI + 조직/권한 조회 성능 개선

| 파일 | 기능 |
|---|---|
| `openmetadata-ui/.../rest/kbImpersonationAPI-kb-cust.ts` | `POST /users/impersonate/{name}` 호출 래퍼 |
| `openmetadata-ui/.../utils/ImpersonationUtils-kb-cust.ts` | 전환 시작/종료 — 원래 admin 토큰을 sessionStorage에 보관 후 대상 유저 토큰으로 교체, 종료 시 복원 |
| `openmetadata-ui/.../components/NavBar/ImpersonationSwitcher-kb-cust.tsx` | 상단바 admin 전용 아이콘 — 사번/이름 검색 드롭다운, 클릭 시 전환 |
| `openmetadata-ui/.../components/NavBar/ImpersonationBanner-kb-cust.tsx` | 전환 중 상단 배너 ("OOO님으로 보는 중") + 원클릭 복귀 버튼 |

| `_result/delete_system_tags-kb-cust.py` | 이미 DB에 들어있는 시스템 기본 태그(Tier/PII/PersonalData/Certification) 1회성 hard-delete 스크립트 — TagResource.java 수정과 함께 사용, 삭제 후 재부팅해도 안 돌아옴 |
