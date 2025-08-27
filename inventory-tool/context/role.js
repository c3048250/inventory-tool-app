export const ROLES = {
  Admin: "Admin",
  ProjectManager: "ProjectManager",
  Manager: "Manager",
  Secretary: "Secretary",
};

export const PERMISSIONS = {
  Admin: [
    "Dashboard","AddMaterial","Receive","Dispatch",
    "Report","Profitloss","InventoryLog","CreateUser","BackupRestore","Materials","ChangePassword", "MaterialDetail", "EditMaterial"
  ],
  ProjectManager: [
    "Projects", "CreateProject", "Dashboard","Report","Profitloss","InventoryLog","Materials", "Dispatch", "AddMaterial", "Receive", ],
  Manager:        ["Dashboard", "Report","Profitloss","InventoryLog","Materials","ChangePassword"],
  Secretary:      ["Dashboard","AddMaterial","Receive", "Dispatch","InventoryLog","Materials","Report","ChangePassword"],
};