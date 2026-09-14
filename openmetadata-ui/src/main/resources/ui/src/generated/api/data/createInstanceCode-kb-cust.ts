import { InstanceCodeDetail } from '../../entity/data/instanceCode-kb-cust';

/**
 * Create InstanceCode entity request
 */
export interface CreateInstanceCode {
    /**
     * Whether this instance is currently active.
     */
    active?: boolean;
    /**
     * Business instance identifier (업무인스턴스식별자) this InstanceCode represents.
     */
    codeGroup: string;
    /**
     * Display name of the instance.
     */
    codeGroupName: string;
    /**
     * The code values belonging to this instance.
     */
    codes?: InstanceCodeDetail[];
    /**
     * Description of the InstanceCode instance.
     */
    description?: string;
    /**
     * Display Name that identifies this InstanceCode.
     */
    displayName?: string;
    /**
     * Name that identifies this InstanceCode.
     */
    name: string;
}
