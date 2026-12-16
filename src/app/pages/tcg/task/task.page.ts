import { Component, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { StatusEnum } from 'src/app/services/ionic.services.common/enum/status.enum';
import { ToastService } from 'src/app/services/ionic.services.common/toast.service';
import { TaskService } from 'src/app/services/task.service';
import { Task } from '../../../models/Task';
import { TaskStatusEnum } from 'src/app/constants/TaskStatusEnum';
import moment from 'moment';
import { MessageEnum } from 'src/app/services/ionic.services.common/enum/MessageEnum';

@Component({ 
  standalone: false,
  selector: 'app-task',
  templateUrl: './task.page.html',
  styleUrls: ['./task.page.scss'],
})
export class TaskPage implements OnInit {
  protected TaskStatusEnum = TaskStatusEnum;

  protected typesName = signal<boolean[]>([]);
  protected tasksDeleted = signal<number[]>([]);
  protected tasksModified = signal<Task[]>([]);

  private tasks: Task[] = [];

  creationformGroup!: FormGroup;
  editionformGroup!: FormGroup;

  constructor(
    private formBuilder: FormBuilder, 
    private toastService: ToastService,
    private taskService: TaskService) 
  { 
    moment.locale('fr');

    this.createCreationForm();  
    this.createEditionForm();
  }

  get formArrayTasks() {
    return this.editionformGroup.get('tasks') as FormArray;
  }
  
  async ngOnInit() {
    this.createTasksForm();
  }

  private createCreationForm() {
    this.creationformGroup = this.formBuilder.group({
      name: [undefined, Validators.compose([Validators.required])],
    });
  }

  private createEditionForm() {
    this.editionformGroup = this.formBuilder.group({
       tasks: this.formBuilder.array([]),
    });
  }

  private async createTasksForm() {
    this.tasks = (await this.taskService.getAll()).sort((a, b) => moment(a.creationDate).isAfter(b.creationDate) ? 1 : -1);
 
    // correspondance tache pour l'affichage basculée
    this.setTypesName(this.tasks.map((x) => true));

    // parcours des taches et création des groupe de contrôle pour chaque task
    this.tasks.map((task: Task) => {

      let group = this.formBuilder.group(
      {
        name: [task.name, Validators.required], 
        status: [task.statusID == TaskStatusEnum.Pending ? false : true, Validators.required], 
        statusID: [task.statusID, Validators.required],
        date: [task.creationDate],
        id: [task.id, Validators.required]
      });  

      // attache d'un event sur le group
      group.events.subscribe((item) =>{});

      this.formArrayTasks.push(group);// ajout des group de control au formarray
    }); 
  }

  onStatusChanged(event: CustomEvent, form: any){
    form.patchValue({statusID: event.detail.checked ? TaskStatusEnum.Finished : TaskStatusEnum.Pending,});

    this.updateCounters();
  }

  onNameChanged(){
    this.updateCounters();
  }

  async onSubmitCreate(task: Task){
    task.statusID = TaskStatusEnum.Pending;
    task.creationDate = moment().format('YYYY-MM-DD');

    const result = await this.taskService.create(task)

    if(result?.changes?.lastId != undefined && result?.changes?.lastId > 0){
      this.toastService.get("Tache créée", StatusEnum.Success);

      this.createCreationForm();       
      this.createEditionForm();
      this.createTasksForm();
    }
    else{
      this.toastService.get("Une erreur est survenue", StatusEnum.Danger);
    } 
  }

  async onEditTask(idx: number) {
    this.updateTypesName(idx);
  } 

  async onDeleteTask(idx: number) {
    this.formArrayTasks.removeAt(idx);

    this.updateCounters();
  } 
  
  async onSubmitEdit(form: any) {
    // récupération des ids manquants pour suppression
    if(this.tasksDeleted().length > 0){
      let success = false;

      await Promise
        .all(this.tasksDeleted().map(task => this.taskService.delete(task)))
        .then(async (values) => { 
          success = values.every(result => (result.changes?.changes ?? 0) > 0);
        });

      if(success){
        this.toastService.get(`${this.tasksDeleted().length} tâches supprimées.`, StatusEnum.Success)
      }
      else{
        this.toastService.get(MessageEnum.AppError, StatusEnum.Danger)
      }
    }

    // edition en masse des taches
    // récupération des taches modifié
    if(this.tasksModified().length > 0){
      let success = false;

      await Promise
        .all(this.tasksModified().map(task => this.taskService.update(task)))
        .then(async (values) => { 
          success = values.every(result => (result.changes?.changes ?? 0) > 0);
        });

      if(success){
        this.toastService.get(`${this.tasksModified().length} tâches modifiées.`, StatusEnum.Success)
      }
      else{
        this.toastService.get(MessageEnum.AppError, StatusEnum.Danger)
      }     
    }

    this.resetCounters();
  }

  updateCounters(){
    const formValues = this.editionformGroup.value.tasks as Task[];

    const deletedIDs = this.tasks.map(t => t.id).filter(id => Object.values(formValues).map(t => t.id).includes(id) == false);

    const tasksModified = formValues.filter((task) => 
    {
      const taskModified = this.tasks.find(t => t.id == task.id);

      return taskModified?.name != task.name || taskModified?.statusID != task.statusID;
    });

    this.setCountTaskDeleted(deletedIDs);
    this.setCountTaskModified(tasksModified);
  }
  
  resetCounters(){
    this.setCountTaskDeleted([]);
    this.setCountTaskModified([]);
  }

  setTypesName(value: boolean[]){
    this.typesName.set(value)
  }

  setCountTaskDeleted(value: number[]){
    this.tasksDeleted.set(value)
  }

  setCountTaskModified(value: Task[]){
    this.tasksModified.set(value)
  }

  updateTypesName(idx: number){
    this.typesName()[idx] =  this.typesName()[idx] == false ? true : false;

    this.typesName.set( this.typesName());
  }
}
