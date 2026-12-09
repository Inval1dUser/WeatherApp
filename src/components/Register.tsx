'use strict'

import { useState } from "react";


interface RegisterForm {
    username: string;
    password: string;
    confirmPassword: string;
}

export default function Register() {
    
    const [form, setForm] = useState<RegisterForm>({ username: '', password: '', confirmPassword: '' });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm(prevForm => ({ ...prevForm, [name]: value }));
    }

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();

        //Place holder, replace with acutal logic for registration
        if (form.password !== form.confirmPassword) {
            alert("Passwords do not match");
            return;
        }
        //Place holder, remove when login logic complete
        console.log(form);
    }

    return(
        <div>
            <form onSubmit={handleSubmit}>
                <input name = "username" value = {form.username}  placeholder="Username" required onChange={handleChange} type="text" />
                <input name = "password" value = {form.password} placeholder = "Password" required onChange={handleChange} type="password" />
                <input name = "confirmPassword" value = {form.confirmPassword} placeholder = "Confirm Password" required onChange={handleChange} type="password" />
                <button type = "submit">Register</button>
            </form>
        </div>
    )
}
