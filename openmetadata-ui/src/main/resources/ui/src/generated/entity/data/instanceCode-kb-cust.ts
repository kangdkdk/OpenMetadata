/**
 * This schema defines the InstanceCode entity. An `InstanceCode` represents one business
 * instance (업무인스턴스, e.g. 'PAYMENT_METHOD') and embeds the list of code values that
 * belong to it (e.g. '01' = 'Credit Card', '02' = 'Bank Transfer') - matching the source
 * DataHub connector's kbInstance model, where one instance groups many code values rather
 * than one entity per code value.
 */
export interface InstanceCode {
    /**
     * Whether this instance is currently active.
     */
    active?: boolean;
    /**
     * Change that lead to this version of the entity.
     */
    changeDescription?: ChangeDescription;
    /**
     * Business instance identifier (업무인스턴스식별자). Example: 'PAYMENT_METHOD'.
     */
    codeGroup: string;
    /**
     * Display name of the instance. Example: '결제수단코드'.
     */
    codeGroupName: string;
    /**
     * The code values belonging to this instance.
     */
    codes?: InstanceCodeDetail[];
    /**
     * When `true` indicates the entity has been soft deleted.
     */
    deleted?: boolean;
    /**
     * Description of this InstanceCode.
     */
    description?: string;
    /**
     * Name used for display purposes.
     */
    displayName?: string;
    /**
     * FullyQualifiedName same as `name`.
     */
    fullyQualifiedName?: string;
    /**
     * Link to the resource corresponding to this entity.
     */
    href?: string;
    /**
     * Unique identifier of this InstanceCode instance.
     */
    id: string;
    /**
     * Change that lead to this version of the entity.
     */
    incrementalChangeDescription?: ChangeDescription;
    /**
     * A unique name that identifies this InstanceCode - the business instance identifier
     * (업무인스턴스식별자). Example: 'PAYMENT_METHOD'.
     */
    name: string;
    /**
     * Last update time corresponding to the new version of the entity in Unix epoch time
     * milliseconds.
     */
    updatedAt?: number;
    /**
     * User who made the update.
     */
    updatedBy?: string;
    /**
     * Metadata version of the entity.
     */
    version?: number;
}

export interface InstanceCodeDetail {
    /**
     * Display name for the code value. Example: 'Credit Card'.
     */
    codeName: string;
    /**
     * The code value within this instance. Example: '01'.
     */
    codeValue: string;
    /**
     * Date this code value was registered, in 'yyyyMMdd' format.
     */
    registeredDate?: string;
    /**
     * Sort order of this code value within the instance.
     */
    sortOrder?: number;
}

/**
 * Change that lead to this version of the entity.
 *
 * Description of the change.
 */
export interface ChangeDescription {
    changeSummary?: { [key: string]: ChangeSummary };
    /**
     * Names of fields added during the version changes.
     */
    fieldsAdded?: FieldChange[];
    /**
     * Fields deleted during the version changes with old value before deleted.
     */
    fieldsDeleted?: FieldChange[];
    /**
     * Fields modified during the version changes with old and new values.
     */
    fieldsUpdated?: FieldChange[];
    /**
     * When a change did not result in change, this could be same as the current version.
     */
    previousVersion?: number;
}

export interface ChangeSummary {
    changedAt?: number;
    /**
     * Name of the user or bot who made this change
     */
    changedBy?:    string;
    changeSource?: ChangeSource;
    [property: string]: any;
}

/**
 * The source of the change. This will change based on the context of the change (example:
 * manual vs programmatic)
 */
export enum ChangeSource {
    Automated = "Automated",
    Derived = "Derived",
    Ingested = "Ingested",
    Manual = "Manual",
    Propagated = "Propagated",
    Suggested = "Suggested",
}

export interface FieldChange {
    /**
     * Name of the entity field that changed.
     */
    name?: string;
    /**
     * New value of the field. Note that this is a JSON string and use the corresponding field
     * type to deserialize it.
     */
    newValue?: any;
    /**
     * Previous value of the field. Note that this is a JSON string and use the corresponding
     * field type to deserialize it.
     */
    oldValue?: any;
}
