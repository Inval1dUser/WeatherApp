import type { CSSProperties } from "react";
import { Container, List, ListItem } from "@mui/material";
import Navbar from "../components/Navbar";
import "./AboutUs.css";

const techStack = [
  "React 19 + TypeScript",
  "Vite",
  "Material UI",
  "React Router",
  "Express + PostgreSQL",
  "Mapbox GL + Open-Meteo",
];

const memberList = [
  { name: "Beck Chandler", url: "https://github.com/Inval1dUser" },
  { name: "Harley Guan", url: "https://github.com/SpringWind-EC" },
  { name: "Samir Samara", url: "https://github.com/LetMeGetAByte" },
  { name: "Austin Butcher", url: "https://github.com/austin308" },
];

const textUnderline: CSSProperties = { textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: '#a0979aff', textDecorationThickness: '.075em' };

export default function AboutUs() {
  return (
    <div>
      <Navbar />
      <Container
        sx={{
          display: 'flex',
          flexDirection: 'column',

          width: '87.5%',
          maxWidth: '1600px',
          marginInline: 'auto',
          padding: '2.25em',
          marginTop: '1.5em',
          background: 'color-mix(in srgb, var(--bg), white 2%)', // slightly lighter than the page
          border: '12px solid var(--bg)', // current page color shows as the border
          borderRadius: '5em',

          '@media (max-width: 1068px)': {
            width: '92%',
            padding: '24px',
          },

          '@media (max-width: 734px)': {
            width: '96%',
            padding: '16px',
            gridTemplateColumns: '1fr',
            gap: '16px',
          },
        }}>
        <div style={{
          maxWidth: '1600px',
          margin: '3 auto',

        }}>
          <div style={{
            textAnchor: 'middle',
            textAlign: 'center',
            textAlignLast: 'center',
          }}>
            <h1 style={{
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              fontSize: 'clamp(2rem, 6vw, 3rem)',
              fontWeight: 'bold',
              color: 'var(--text)',
              ...textUnderline
            }}>
              About Us
            </h1>
          </div>
          <div style={{
            fontSize: '18px',
            lineHeight: '1.6',
            marginTop: '16px',
            textAlign: 'justify',

          }}>
            <Container style={{
              display: 'flex',
              flexDirection: 'column',
              //paddingBottom: '32px',
            }}>
              <article className="about-body" style={{
                display: 'block',
                overflow: 'auto',
                fontFamily: 'inter, sans-serif',
                lineHeight: '1.6',
                marginTop: '16px',
                textAlign: 'center',
                overlay: 'auto',
                flexDirection: 'initial',
              }}>
                <p>
                  Welcome to the Weather Tracker, a simple way to check the weather
                  wherever you are headed.
                </p>
                <p>
                  Search for any location and see live results as you type, explore
                  conditions on the map, and create an account to keep your preferences
                  with you. Choose "Remember me" and we will keep you signed in on your
                  device.
                </p>
                <p>
                  Weather Tracker is a student project built with React and TypeScript
                  for the Winter 2026 Project 2 course.
                </p>
              </article>
            </Container>
            <div style={{
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'space-around',
              marginTop: '1.5em',
              marginBlock: '1.5em',
            }}>
              <div>
                <List style={{
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}>
                  <ListItem style={{ justifyContent: 'center', textAlign: 'center', ...textUnderline }}>
                    <strong>Project Tooling & Tech Stack</strong>
                  </ListItem>
                  {techStack.map((tech) => (
                    <ListItem key={tech} style={{ justifyContent: 'center', textAlign: 'center' }}>{tech}
                    </ListItem>
                  ))}
                </List>
              </div>
              <div>
                <List style={{ textAlign: 'center' }}>
                  <ListItem style={{ justifyContent: 'center', textAlign: 'center', ...textUnderline }}>
                    <strong>Project Members</strong>
                  </ListItem>
                  {memberList.map(({ name, url }) => (
                    <ListItem key={name} style={{ justifyContent: 'center', textAlign: 'center' }}>
                      <a href={url} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>{name}</a>
                    </ListItem>
                  ))}
                </List>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
};
