import { Injectable } from '@angular/core';
import { tableName } from '../constants/table-names';
import { StorageService } from './capacitor.services.common/storage-service';
import moment from 'moment';
import { Task } from '../models/Task';
import { capSQLiteChanges } from '@capacitor-community/sqlite';

@Injectable({
    providedIn: 'root',
})
export class TaskService {

    constructor(private storageService: StorageService) 
    {
        moment.locale('fr');
    }

    async create(task: Task): Promise<capSQLiteChanges>{
        const sql = `
            INSERT INTO ${tableName.task} (name, statusID, creationDate) 
            VALUES (?, ?, ?)`;

        return await this.storageService.getDb().run(sql, 
            [
                task.name, 
                task.statusID, 
                task.creationDate,
            ]);   
    } 
    
    async update(task: Task): Promise<capSQLiteChanges> {
        const sql = `
            UPDATE ${tableName.task}
            SET name = ?
            WHERE id = ?`;

        return await this.storageService.getDb().run(sql, [task.name, task.id]);
    }

    async delete(id: number){
        const sql = `DELETE FROM ${tableName.task} WHERE id = ?`;

        return await this.storageService.getDb().run(sql, [id]);
    }
}