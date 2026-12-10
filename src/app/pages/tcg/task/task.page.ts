import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({ 
  standalone: false,
  selector: 'app-task',
  templateUrl: './task.page.html',
  styleUrls: ['./task.page.scss'],
})
export class TaskPage implements OnInit {
  creationformGroup!: FormGroup;
  editionformGroup!: FormGroup;

  constructor(private formBuilder: FormBuilder) { 
    this.createCreationForm();  
    this.createEditionformGroup();
  }

  ngOnInit() {
  }

  private createCreationForm() {
    this.creationformGroup = this.formBuilder.group({
      name: [undefined, Validators.compose([Validators.required])],
    });
  }

  private createEditionformGroup() {
    this.editionformGroup = this.formBuilder.group({
      name: [undefined, Validators.compose([Validators.required])],
    });
  }
}
