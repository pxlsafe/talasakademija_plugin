function importVideo(path) {
    try {
        var file = new File(path);
        if (!file.exists) {
            alert("File not found: " + path); 
            return "error: Video file not found";
        }
        
        app.project.importFiles([file.fsName], true, app.project.rootItem, false);
        return "success";
    } catch (e) {
        alert("Import error: " + e.toString()); 
        return "error: " + e.toString();
    }
}

function removeFromProject(path) {
    try {
        var item = findProjectItem(path);
        if (item) {
            item.select();
            item.remove();
        }
        return "success";
    } catch (e) {
        return "error: " + e.toString();
    }
}

function findProjectItem(path) {
    
    path = path.replace(/\\/g, '/');
    
    for (var i = 1; i <= app.project.rootItem.children.numItems; i++) {
        var item = app.project.rootItem.children[i];
        if (item && item.type === ProjectItemType.CLIP) {
            var itemPath = item.getMediaPath();
            itemPath = itemPath.replace(/\\/g, '/');
            if (itemPath === path) {
                return item;
            }
        }
    }
    return null;
}