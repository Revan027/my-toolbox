import { TaskStatusEnum } from "../constants/TaskStatusEnum";

export class Task {
    constructor() {}

    id: number = 0;
    name!: string;
    creationDate!: string;
    statusID!: TaskStatusEnum
}
