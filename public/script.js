const API_URL = "http://localhost:3000/students";

document.addEventListener("DOMContentLoaded", () => {
    loadStudents();
});

document.getElementById("student-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    //use .trim to remove any leading or trailing whitespace from the input values
    const S_NAME = document.getElementById("S_NAME").value.trim();
    const S_SURNAME = document.getElementById("S_SURNAME").value.trim();
    const S_EMAIL = document.getElementById("S_EMAIL").value.trim();

    //basic client side validation to ensure for form submission
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        alert("Please fill in all fields."); 
        return; //stop the function if validiation fails
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ S_NAME, S_SURNAME, S_EMAIL })
        });

        //ALWAYS ATTEMPT TO PARSE THE RESPONSE AS JSON, EVEN IF ITS AN ERROR
        //THE SERVER IS NOW GUARANTEED TO SEND JSON RESPONSES FOR ERRORS AND SUCCESS
        const result = await response.json();

        if (!response.ok) { //check if the HTTP status code is not in the 200-299 range
            console.error("Error adding student (backend response):", result);
            alert(`Error adding student: ${result.message || result.error || 'Unknown Error'}`);
            return; //stop execution if there was a server side error
        }

        console.log("student added successfully:", result);
        alert(result.message); //display the success message from the server
        e.target.reset(); //clear the form fields
        loadStudents(); // reload the student list to show the new entry
    } catch (error) {
        //this catch block handles network errors or issues with parsing JSON
        console.error("error adding student(network or JSON parsing issue): ", error);
        alert("a network error occurred or the server response was invalid. please check your browser's console for details.");
    }
});

async function loadStudents() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) { //check if the http status code is not in the 200-299 range
            const errorData = await response.json(); //attempt to parse error as json
            console.error("error fetching students (backend response):", errorData);
            alert(`error loading students: ${errorData.message || errorData.error || 'unknown error'}`);
            return; //stop execution if there was a server side error
        }

        const students = await response.json(); //parse the successful json response

        const tbody = document.getElementById("student-table-body");
        tbody.innerHTML = ""; //clear existing rows in the table

        if(students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5"> No students found. add some! </td></tr>';
            return;
        }

        students.forEach(student => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${student.ID}</td>
                <td><input type="text" value="${student.S_NAME}" data-original= "${student.S_NAME}"/></td>
                <td><input type="text" value="${student.S_SURNAME}" data-original= "${student.S_SURNAME}"/></td>
                <td><input type="email" value="${student.S_EMAIL}" data-original= "${student.S_EMAIL}"/></td>
                <td>
                    <button class ="update" onclick="updateStudent(${student.ID}, this)">Update</button>
                    <button class = "delete" onclick="deleteStudent(${student.ID})" >Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) { 
        //this catch block handles network errors or issues with parsing json
        console.error("Error fetching students (network or json parsing issue): ", error);
        alert("a network error occurred or the servers response was invalid. please check your browsers console for details");
    }
}    

async function updateStudent(id, btn) { //input fields
    const row = btn.closest("tr");
    const S_NAME_input = row.children[1].children[0];
    const S_SURNAME_input = row.children[2].children[0];
    const S_EMAIL_input = row.children[3].children[0];

    const S_NAME = S_NAME_input.value.trim();
    const S_SURNAME = S_SURNAME_input.value.trim();
    const S_EMAIL = S_EMAIL_input.value.trim();

    //check if values have actually changed before sending update request
    if (S_NAME === S_NAME_input.dataset.original &&
        S_SURNAME === S_SURNAME_input.dataset.original &&
        S_EMAIL === S_EMAIL_input.dataset.original) {
        alert("no changes detected. Nothing to update.");
        return;
    }
//removed "}" from this line. if somethings broken replace this line
//client side validation for update fields
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        alert("All fields (name, surname, email) are required for update");
        return;
    }

try {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ S_NAME, S_SURNAME, S_EMAIL })
    });
    
    const result = await response.json();

    if (!response.ok) {
        console.error(`error updating student ID ${id} (backend response):`,);
        alert(`error updating student: ${result.message || result.error || 'unkown error'}`);

    }

    console.log("student updated:",result);
    alert(result.message);
    loadStudents(); //reload table to reflect updated data
} catch (error) {
    console.error(`error updating student ID ${id} (network or json parsing issue): `, error);
    alert("a network error occurred or the servers response was invalid. please check your browsers console for details.");
}
}

async function deleteStudent(id) {
    if (!confirm(`are you sure you want to delete student with ID ${id}? this action cannot be undone`)) {
        return; //user cancelled the deletion
    }

    try {
        const response = await fetch (`${API_URL}/${id}` , {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            console.error(`error deleting student ID ${id} (backend response):`, result);
            alert(`error deleting student: ${result.message} || result.error || 'unknown error'}`);
            return;
        }

        console.log("student deleted", result);
        alert(result.message);
        loadStudents(); //reload table to remove deleted entry
    } catch (error) {
        console.error (`error deleting student ID ${id} (network or json parsing issue): `, error);
        alert("a network error occured or the servers response was invalid. please check your browsers console for details.");
    }
}