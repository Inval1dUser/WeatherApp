'use strict'

import { useState } from "react";


interface LoginForm {
    username: string;
    password: string;
}

export default function Login() {
    
    const [form, setForm] = useState<LoginForm>({ username: '', password: '' });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm(prevForm => ({ ...prevForm, [name]: value }));
    }

    const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();

        //Place holder, remove when login logic complete
        console.log(form);
    }

    return(
        <div>
            <form onSubmit={handleSubmit}>
                <input name = "username" value = {form.username}  placeholder="Username" required onChange={handleChange} type="text" />
                <input name = "password" value = {form.password} placeholder = "Password" required onChange={handleChange} type="password" />
                <button type = "submit">Login</button>
            </form>
        </div>
    )
}
